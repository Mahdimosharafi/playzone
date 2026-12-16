export interface RawTrackCandidate {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  previewUrl: string;
  artworkUrl?: string;
}

export interface HardSongRound {
  id: number;
  previewUrl: string;
  artworkUrl: string;
  correctTitle: string;
  correctArtist: string;
  options: string[];
  correctIdx: number;
  genre: string;
  suggestedStartSec: number;
  isSameArtistHardMode: boolean;
}

const INSTRUMENTAL_PATTERN =
  /\b(instrumental|karaoke|soundtrack|ost|score|overture|prelude|interlude|theme from|reprise|orchestral|piano cover|lullaby|ambient)\b|بی.?کلام|بیکلام|موسیقی متن|تیتراژ|بی کلام/i;

export function isVocalTrackCandidate(track: {
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  previewUrl?: string;
}): boolean {
  if (!track.trackName || !track.artistName || !track.previewUrl) return false;
  const combined = `${track.trackName} ${track.collectionName || ''}`;
  if (INSTRUMENTAL_PATTERN.test(combined)) return false;
  return true;
}

export function normalizeTrackTitle(title: string): string {
  return title
    .replace(/\s*\([^)]*(remaster|live|remix|version|edit|feat\.|ft\.)[^)]*\)/gi, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .trim();
}

export function buildHardSongRounds(
  pool: RawTrackCandidate[],
  genre: string,
  maxRounds = 5
): HardSongRound[] {
  const vocalPool = pool.filter(isVocalTrackCandidate);
  if (vocalPool.length < 4) return [];

  const shuffled = [...vocalPool].sort(() => Math.random() - 0.5);
  const rounds: HardSongRound[] = [];

  for (const target of shuffled) {
    if (rounds.length >= maxRounds) break;
    const cleanTargetTitle = normalizeTrackTitle(target.trackName);
    const targetArtistNorm = target.artistName.trim().toLowerCase();

    // Prefer distractors from the SAME artist first so players cannot guess solely by singer's voice!
    const sameArtist = vocalPool.filter(
      (c) =>
        c.trackId !== target.trackId &&
        normalizeTrackTitle(c.trackName).toLowerCase() !== cleanTargetTitle.toLowerCase() &&
        c.artistName.trim().toLowerCase() === targetArtistNorm
    );

    const otherArtists = vocalPool.filter(
      (c) =>
        c.trackId !== target.trackId &&
        normalizeTrackTitle(c.trackName).toLowerCase() !== cleanTargetTitle.toLowerCase() &&
        c.artistName.trim().toLowerCase() !== targetArtistNorm
    );

    const pickedDistractors: RawTrackCandidate[] = [];
    const usedTitles = new Set<string>([cleanTargetTitle.toLowerCase()]);

    const pushUnique = (list: RawTrackCandidate[]) => {
      const randList = [...list].sort(() => Math.random() - 0.5);
      for (const item of randList) {
        if (pickedDistractors.length >= 3) break;
        const norm = normalizeTrackTitle(item.trackName).toLowerCase();
        if (usedTitles.has(norm)) continue;
        usedTitles.add(norm);
        pickedDistractors.push(item);
      }
    };

    pushUnique(sameArtist);
    if (pickedDistractors.length < 3) {
      pushUnique(otherArtists);
    }
    if (pickedDistractors.length < 3) continue;

    const allSameArtist = pickedDistractors.every(
      (d) => d.artistName.trim().toLowerCase() === targetArtistNorm
    );

    const formatOption = (item: RawTrackCandidate) =>
      `${normalizeTrackTitle(item.trackName)} — ${item.artistName}`;

    const correctLabel = formatOption(target);
    const options = pickedDistractors.map(formatOption);
    const correctIdx = Math.floor(Math.random() * 4);
    options.splice(correctIdx, 0, correctLabel);

    rounds.push({
      id: target.trackId,
      previewUrl: target.previewUrl,
      artworkUrl: target.artworkUrl || '',
      correctTitle: cleanTargetTitle,
      correctArtist: target.artistName,
      options,
      correctIdx,
      genre,
      // Skip early instrumental intro bars (usually 0-7s) so vocals are singing immediately
      suggestedStartSec: 8,
      isSameArtistHardMode: allSameArtist || sameArtist.length >= 2,
    });
  }

  return rounds;
}
