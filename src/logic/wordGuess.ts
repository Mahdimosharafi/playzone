export type LetterFeedback = 'correct' | 'present' | 'absent';

export interface WordEntry {
  word: string;
  hint: string;
}

export const PERSIAN_WORDS: WordEntry[] = [
  { word: 'باران', hint: 'قطره‌های آب از آسمان' },
  { word: 'لبخند', hint: 'نشانه شادی روی چهره' },
  { word: 'ستاره', hint: 'درخشش شب در آسمان' },
  { word: 'پنجره', hint: 'روزنه نور و هوا در خانه' },
  { word: 'مهتاب', hint: 'نور نقره‌ای شب' },
  { word: 'آسمان', hint: 'سقف آبی بالای سر ما' },
  { word: 'طوفان', hint: 'باد شدید و خروشان' },
  { word: 'پاییز', hint: 'فصل برگ‌های نارنجی' },
  { word: 'سپیده', hint: 'روشنی اول صبح' },
  { word: 'پرواز', hint: 'اوج گرفتن در هوا' },
  { word: 'شکوفه', hint: 'گل کوچک درختان بهاری' },
  { word: 'فانوس', hint: 'چراغ قدیمی و دنج' },
  { word: 'شمشیر', hint: 'سلاح افسانه‌ای جنگجویان' },
  { word: 'شطرنج', hint: 'بازی فکری شاه و وزیر' },
  { word: 'تهران', hint: 'پایتخت ایران' },
  { word: 'شیراز', hint: 'شهر شعر و باغ‌های زیبا' },
];

export const PERSIAN_KEYBOARD_ROWS: string[][] = [
  ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج'],
  ['ش', 'س', 'ی', 'ب', 'ل', 'ا', 'آ', 'ت', 'ن', 'م', 'ک', 'گ'],
  ['ظ', 'ط', 'ز', 'ر', 'ذ', 'د', 'پ', 'و', 'چ', 'ژ'],
];

export function evaluateGuess(guess: string, target: string): LetterFeedback[] {
  const guessChars = Array.from(guess);
  const targetChars = Array.from(target);
  const result: LetterFeedback[] = new Array(targetChars.length).fill('absent');
  const remainingCounts: Record<string, number> = {};

  for (let i = 0; i < targetChars.length; i++) {
    if (guessChars[i] === targetChars[i]) {
      result[i] = 'correct';
    } else {
      const ch = targetChars[i];
      remainingCounts[ch] = (remainingCounts[ch] || 0) + 1;
    }
  }

  for (let i = 0; i < guessChars.length; i++) {
    if (result[i] === 'correct') continue;
    const ch = guessChars[i];
    if (remainingCounts[ch] && remainingCounts[ch] > 0) {
      result[i] = 'present';
      remainingCounts[ch] -= 1;
    }
  }

  return result;
}

export function getKeyboardStatuses(
  guesses: string[],
  target: string
): Record<string, LetterFeedback> {
  const priority: Record<LetterFeedback, number> = {
    absent: 1,
    present: 2,
    correct: 3,
  };
  const map: Record<string, LetterFeedback> = {};

  for (const g of guesses) {
    const evals = evaluateGuess(g, target);
    const chars = Array.from(g);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const fb = evals[i];
      if (!map[ch] || priority[fb] > priority[map[ch]]) {
        map[ch] = fb;
      }
    }
  }
  return map;
}
