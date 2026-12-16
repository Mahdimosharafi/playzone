export interface WikiSummaryItem {
  title: string;
  extract: string;
  pageUrl?: string;
}

export interface LiveWordItem {
  word: string;
  hint: string;
  sourceTitle: string;
}

export interface LiveTriviaItem {
  q: string;
  options: string[];
  correctIdx: number;
  category: string;
  explanation: string;
  sourceUrl?: string;
}

const PERSIAN_FIVE_LETTER_RE = /^[\u0622\u0627\u0628\u067e\u062a-\u062c\u0686\u062d-\u0632\u0698\u0633-\u063a\u0641\u0642\u06a9\u06af\u0644-\u0648\u06cc]{5}$/;

const STOP_WORDS = new Set([
  'استاد',
  'بسیار',
  'همچنین',
  'درباره',
  'مختلف',
  'می‌شود',
  'هستند',
  'ایشان',
  'دارای',
  'عنوان',
  'دیگری',
  'بیشتر',
  'بودند',
  'داشته',
  'مقابل',
]);

export function extractFiveLetterPersianWords(
  summaries: WikiSummaryItem[],
  limit = 10
): LiveWordItem[] {
  const seen = new Set<string>();
  const results: LiveWordItem[] = [];

  for (const item of summaries) {
    const cleanText = item.extract
      .replace(/[.,،؛:()«»"\[\]؟!]/g, ' ')
      .split(/\s+/);

    for (const token of cleanText) {
      if (
        PERSIAN_FIVE_LETTER_RE.test(token) &&
        !STOP_WORDS.has(token) &&
        !seen.has(token)
      ) {
        seen.add(token);
        const maskedExtract = item.extract.replaceAll(token, '_____');
        const snippet =
          maskedExtract.length > 125
            ? maskedExtract.slice(0, 122) + '...'
            : maskedExtract;
        results.push({
          word: token,
          hint: `از مقاله «${item.title}»: ${snippet}`,
          sourceTitle: item.title,
        });
        if (results.length >= limit) return results;
      }
    }
  }

  return results;
}

const OBSCURE_STUB_PATTERNS = [
  'روستایی در',
  'یک منطقه مسکونی در',
  'یک دهستان در',
  'یک سرده از',
  'یک گونه از',
  'ممکن است به یکی از موارد زیر اشاره',
];

export function isAccessibleWikiTopic(item: WikiSummaryItem): boolean {
  const title = item.title?.trim() || '';
  const extract = item.extract?.trim() || '';
  if (!title || title.length < 2 || title.length > 42) return false;
  if (!extract || extract.length < 65) return false;
  if (OBSCURE_STUB_PATTERNS.some((p) => extract.includes(p))) return false;
  // Avoid code/date-heavy obscure stubs
  if (/\d{4}–\d{4}/.test(title)) return false;
  return true;
}

export function buildTriviaFromWikiSummaries(
  summaries: WikiSummaryItem[],
  questionCount = 6,
  difficulty: 'balanced' | 'challenging' = 'balanced'
): LiveTriviaItem[] {
  const cleanPool = summaries.filter(isAccessibleWikiTopic);
  const usable =
    cleanPool.length >= 4
      ? cleanPool
      : summaries.filter(
          (s) =>
            s.title &&
            s.title.length >= 2 &&
            s.title.length <= 48 &&
            s.extract &&
            s.extract.length >= 55
        );
  if (usable.length < 4) return [];

  const questions: LiveTriviaItem[] = [];
  const total = Math.min(questionCount, usable.length);

  for (let i = 0; i < total; i++) {
    const target = usable[i];
    const baseTitle = target.title.replace(/\s*\([^)]*\)\s*/g, '').trim();
    const distractorCandidates = usable.filter((cand, idx) => {
      if (idx === i) return false;
      const candBase = cand.title.replace(/\s*\([^)]*\)\s*/g, '').trim();
      return !candBase.includes(baseTitle) && !baseTitle.includes(candBase);
    });
    const fallbackCandidates = usable.filter((_, idx) => idx !== i);
    const distractors = (distractorCandidates.length >= 3 ? distractorCandidates : fallbackCandidates)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((d) => d.title);

    const options = [...distractors];
    const correctIdx = Math.floor(Math.random() * 4);
    options.splice(correctIdx, 0, target.title);

    // Mask both full title and parenthetical base title so the answer isn't leaked in the first word
    let clue = target.extract.replaceAll(target.title, '«___»');
    if (baseTitle.length >= 2) {
      clue = clue.replaceAll(baseTitle, '«___»');
    }
    if (difficulty === 'challenging') {
      const titleWords = baseTitle.split(/\s+/).filter((w) => w.length >= 4);
      for (const tw of titleWords) {
        clue = clue.replaceAll(tw, '«___»');
      }
    }
    const maxLen = difficulty === 'balanced' ? 165 : 195;
    const firstSentence = clue.split(/[.؟!]\s+/)[0] || clue;
    const picked = firstSentence.length >= 45 ? firstSentence : clue;
    const shortClue = picked.length > maxLen ? picked.slice(0, maxLen - 3) + '...' : picked;

    questions.push({
      q:
        difficulty === 'balanced'
          ? `این توضیح درباره کدام گزینه درست است؟\n«${shortClue}»`
          : `توضیح زیر مربوط به کدام مورد است؟\n«${shortClue}»`,
      options,
      correctIdx,
      category: difficulty === 'balanced' ? 'اطلاعات عمومی (متعادل)' : 'ویکی‌پدیای فارسی (چالشی)',
      explanation: target.extract.length > 200 ? target.extract.slice(0, 197) + '...' : target.extract,
      sourceUrl: target.pageUrl,
    });
  }

  return questions;
}
