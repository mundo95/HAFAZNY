import { Ayah, MutashabihahPair, RecitationCheckResult, SurahMeta } from '../types/quran';

/**
 * Strips Quranic diacritics, Maddah/Hamza variations, Tatweel, and normalizes letters
 * for diacritics-insensitive Arabic search and recitation comparison.
 * Never mutates the displayed verified Uthmani text.
 */
export function normalizeArabic(input: string): string {
  return input
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // harakat + Quranic stop signs
    .replace(/\u0640/g, '') // tatweel
    .replace(/[أإآٱ]/g, 'ا') // normalize alef forms
    .replace(/ى/g, 'ي') // alef maksura -> yaa
    .replace(/ة/g, 'ه') // taa marbuta -> haa
    .replace(/[^\u0621-\u064A\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitArabicWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

/**
 * Compares a user's Arabic speech transcript against the verified Uthmani Ayah text.
 * Returns word-level matches, missed words, and a calibrated confidence percentage.
 * Note: Never claims to certify Tajweed rules — purely word-level verification.
 */
export function compareRecitationTranscript(
  ayahKey: string,
  expectedArabic: string,
  spokenTranscript: string
): RecitationCheckResult {
  const expectedDisplayWords = splitArabicWords(expectedArabic);
  const expectedNormWords = expectedDisplayWords.map(normalizeArabic).filter(Boolean);
  const spokenNormWords = splitArabicWords(normalizeArabic(spokenTranscript));

  if (expectedNormWords.length === 0) {
    return {
      ayahKey,
      matchRatio: 0,
      confidencePercent: 0,
      verdict: 'repeat',
      matchedWords: [],
      missedWords: [],
      transcript: spokenTranscript,
      checkedAt: Date.now(),
    };
  }

  const spokenSet = new Set(spokenNormWords);
  const matchedWords: string[] = [];
  const missedWords: string[] = [];

  expectedNormWords.forEach((normWord, idx) => {
    const displayWord = expectedDisplayWords[idx] ?? normWord;
    const directHit = spokenSet.has(normWord);
    const rootishHit =
      !directHit &&
      normWord.length >= 3 &&
      spokenNormWords.some(
        (sw) => sw.includes(normWord.slice(0, 3)) || normWord.includes(sw.slice(0, 3))
      );

    if (directHit || rootishHit) {
      matchedWords.push(displayWord);
    } else {
      missedWords.push(displayWord);
    }
  });

  const matchRatio = matchedWords.length / expectedNormWords.length;
  const confidencePercent = Math.round(matchRatio * 100);
  const verdict = matchRatio >= 0.72 ? 'continue' : 'repeat';

  return {
    ayahKey,
    matchRatio,
    confidencePercent,
    verdict,
    matchedWords,
    missedWords,
    transcript: spokenTranscript,
    checkedAt: Date.now(),
  };
}

export interface VerseSearchHit {
  surahNumber: number;
  surahName: string;
  arabicSurahName: string;
  ayahNumber: number;
  arabicText: string;
  translationSnippet: string;
}

/**
 * Diacritics-insensitive search across Arabic verses and English/transliterated text.
 */
export function searchVerses(
  query: string,
  surahsMeta: SurahMeta[],
  ayahCollections: Record<number, Ayah[]>,
  limit = 15
): VerseSearchHit[] {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const normQuery = normalizeArabic(trimmed);
  const lowerQuery = trimmed.toLowerCase();
  const hits: VerseSearchHit[] = [];

  for (const [surahStr, ayahs] of Object.entries(ayahCollections)) {
    const surahNumber = Number(surahStr);
    const meta = surahsMeta.find((s) => s.number === surahNumber);
    if (!meta) continue;

    for (const ayah of ayahs) {
      const arabicMatch =
        normQuery.length >= 2 && normalizeArabic(ayah.arabicText).includes(normQuery);
      const englishMatch = (ayah.translations.en || '').toLowerCase().includes(lowerQuery);
      const translitMatch = ayah.transliteration.toLowerCase().includes(lowerQuery);

      if (arabicMatch || englishMatch || translitMatch) {
        hits.push({
          surahNumber,
          surahName: meta.transliteration,
          arabicSurahName: meta.arabicName,
          ayahNumber: ayah.numberInSurah,
          arabicText: ayah.arabicText,
          translationSnippet: ayah.translations.en || '',
        });
        if (hits.length >= limit) return hits;
      }
    }
  }

  return hits;
}

/**
 * Detects Mutashabihat (look-alike passages) across loaded Surahs using normalized word overlap.
 */
export function detectMutashabihat(
  ayahCollections: Record<number, Ayah[]>
): MutashabihahPair[] {
  const entries: Array<{ surah: number; ayah: Ayah; words: string[] }> = [];

  for (const [surahStr, ayahs] of Object.entries(ayahCollections)) {
    const surah = Number(surahStr);
    for (const ayah of ayahs) {
      const words = splitArabicWords(normalizeArabic(ayah.arabicText));
      if (words.length >= 3) {
        entries.push({ surah, ayah, words });
      }
    }
  }

  const pairs: MutashabihahPair[] = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];
      const setA = new Set(a.words);
      const setB = new Set(b.words);
      let intersection = 0;
      for (const w of setA) {
        if (setB.has(w)) intersection++;
      }
      const union = new Set([...setA, ...setB]).size;
      const similarity = union > 0 ? intersection / union : 0;

      if (similarity >= 0.45 && (a.surah !== b.surah || Math.abs(a.ayah.numberInSurah - b.ayah.numberInSurah) >= 1)) {
        const onlyInA = a.words.filter((w) => !setB.has(w));
        const onlyInB = b.words.filter((w) => !setA.has(w));
        const diffNote =
          onlyInA.length === 0 && onlyInB.length === 0
            ? 'Identical wording — pay attention to surrounding Surah context'
            : `Key distinction: ${onlyInA[0] ?? '—'} vs ${onlyInB[0] ?? '—'}`;

        pairs.push({
          id: `${a.surah}:${a.ayah.numberInSurah}-${b.surah}:${b.ayah.numberInSurah}`,
          surahA: a.surah,
          ayahA: a.ayah.numberInSurah,
          textA: a.ayah.arabicText,
          surahB: b.surah,
          ayahB: b.ayah.numberInSurah,
          textB: b.ayah.arabicText,
          similarity: Math.round(similarity * 100),
          diffNote,
        });
      }
    }
  }

  return pairs.sort((x, y) => y.similarity - x.similarity).slice(0, 12);
}
