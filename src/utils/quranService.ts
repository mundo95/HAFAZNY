import { BUNDLED_SURAHS } from '../data/bundledSurahs';
import { SURAHS_META, TRANSLATION_LANGUAGES } from '../data/surahsMeta';
import { Ayah, SurahData, TranslationCode } from '../types/quran';
import { getCachedSurahText, saveSurahText } from './offlineStorage';

interface AlQuranApiEdition {
  edition: { identifier: string };
  ayahs: Array<{
    number: number;
    numberInSurah: number;
    text: string;
  }>;
}

export async function loadSurahData(
  surahNumber: number,
  translationCode: TranslationCode
): Promise<SurahData> {
  const meta = SURAHS_META.find((s) => s.number === surahNumber) || SURAHS_META[0];
  const langConfig =
    TRANSLATION_LANGUAGES.find((l) => l.code === translationCode) || TRANSLATION_LANGUAGES[0];

  // 1. Check bundled core Surahs first (instant, complete with all 7 languages)
  const bundled = BUNDLED_SURAHS[surahNumber];
  if (bundled) {
    return {
      meta,
      ayahs: bundled,
      source: 'bundled',
    };
  }

  // 2. Check IndexedDB cached Surahs
  const cached = await getCachedSurahText(surahNumber);
  if (cached && cached.ayahs.length > 0 && cached.ayahs[0].translations[translationCode]) {
    return cached;
  }

  // 3. Fetch from AlQuran Cloud API (Arabic Uthmani + Transliteration + requested translation)
  try {
    const editions = ['quran-uthmani', 'en.transliteration', langConfig.alquranEdition].join(',');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(
      `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/${editions}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Quran API returned ${res.status}`);
    }

    const json = (await res.json()) as { data?: AlQuranApiEdition[] };
    const datasets = json.data;
    if (!datasets || datasets.length < 3) {
      throw new Error('Incomplete edition response');
    }

    const arabicEd = datasets.find((d) => d.edition.identifier === 'quran-uthmani') || datasets[0];
    const translitEd =
      datasets.find((d) => d.edition.identifier === 'en.transliteration') || datasets[1];
    const transEd =
      datasets.find((d) => d.edition.identifier === langConfig.alquranEdition) || datasets[2];

    const ayahs: Ayah[] = arabicEd.ayahs.map((a, idx) => {
      const existingTranslations = cached?.ayahs[idx]?.translations ?? {};
      return {
        numberInSurah: a.numberInSurah,
        globalNumber: a.number,
        arabicText: a.text,
        transliteration: translitEd.ayahs[idx]?.text ?? '',
        translations: {
          ...existingTranslations,
          [translationCode]: transEd.ayahs[idx]?.text ?? '',
        },
      };
    });

    const result: SurahData = {
      meta,
      ayahs,
      source: 'network',
    };
    await saveSurahText(result);
    return result;
  } catch (err) {
    // If we have cached Arabic text in another language, return it gracefully rather than failing completely
    if (cached) {
      return cached;
    }
    throw err;
  }
}
