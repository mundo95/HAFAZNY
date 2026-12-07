import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareRecitationTranscript,
  detectMutashabihat,
  normalizeArabic,
  searchVerses,
} from './arabicMatching';
import {
  computeAdaptiveKhatmMetrics,
  getDueRevisionQueue,
  updateAyahProgress,
} from './hifzPlanner';
import { BUNDLED_SURAHS } from '../data/bundledSurahs';
import { findSurahByPage, SURAHS_META } from '../data/surahsMeta';
import { computeActiveWordIndex } from './learnerEngine';

test('normalizeArabic strips diacritics and normalizes alef/yaa/taa marbuta', () => {
  assert.equal(
    normalizeArabic('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'),
    'بسم الله الرحمن الرحيم'
  );
  assert.equal(normalizeArabic('الصَّلَاةُ'), 'الصلاه');
  assert.equal(normalizeArabic('ٱلضُّحَىٰ'), 'الضحي');
});

test('searchVerses finds verses ignoring Arabic diacritics', () => {
  const hits = searchVerses('الحمد لله رب', SURAHS_META, BUNDLED_SURAHS);
  assert.ok(hits.length > 0);
  assert.equal(hits[0].surahNumber, 1);
  assert.equal(hits[0].ayahNumber, 2);
});

test('compareRecitationTranscript identifies accurate vs missed words and verdict', () => {
  const expected = 'قُلْ هُوَ ٱللَّهُ أَحَدٌ';
  const good = compareRecitationTranscript('112:1', expected, 'قل هو الله احد');
  assert.equal(good.verdict, 'continue');
  assert.equal(good.confidencePercent, 100);
  assert.equal(good.missedWords.length, 0);

  const partial = compareRecitationTranscript('112:1', expected, 'قل هو');
  assert.equal(partial.verdict, 'repeat');
  assert.ok(partial.missedWords.length >= 2);
});

test('detectMutashabihat finds look-alike verses across bundled Surahs', () => {
  const pairs = detectMutashabihat(BUNDLED_SURAHS);
  assert.ok(pairs.length > 0);
  assert.ok(pairs.some((p) => p.similarity >= 45));
});

test('adaptive khatm planner recalibrates smoothly when days are missed', () => {
  const metrics = computeAdaptiveKhatmMetrics({
    targetDays: 30,
    pagesCompleted: 64,
    daysElapsed: 10,
    missedDays: 2,
    groupName: 'Family',
    groupPagesTotal: 120,
  });
  assert.equal(metrics.remainingPages, 540);
  assert.equal(metrics.remainingDays, 20);
  assert.equal(metrics.recommendedPagesPerDay, 27);
  assert.ok(metrics.statusLabel.includes('Recalibrated'));
});

test('spaced repetition progress tracks slip-ups and sorts due queue', () => {
  const now = 1_700_000_000_000;
  const slipRec = updateAyahProgress(undefined, 112, 3, 'slip', ['يولد'], now);
  const strongRec = updateAyahProgress(undefined, 1, 1, 'strong', [], now);
  assert.equal(slipRec.strength, 'review');
  assert.equal(slipRec.slipUps, 1);
  assert.equal(strongRec.strength, 'learning');

  const due = getDueRevisionQueue({ '112:3': slipRec, '1:1': strongRec }, now + 1000);
  assert.equal(due.length, 1);
  assert.equal(due[0].key, '112:3');
});

test('findSurahByPage maps Madani Mushaf pages accurately', () => {
  assert.equal(findSurahByPage(1).number, 1);
  assert.equal(findSurahByPage(562).number, 67); // Al-Mulk
  assert.equal(findSurahByPage(604).number, 112); // Juz Amma final page
});

test('computeActiveWordIndex highlights words proportionally over audio duration', () => {
  const ayah = 'قُلْ هُوَ ٱللَّهُ أَحَدٌ';
  assert.equal(computeActiveWordIndex(ayah, 0.1, 4), 0);
  assert.equal(computeActiveWordIndex(ayah, 2.5, 4), 2);
  assert.equal(computeActiveWordIndex(ayah, 3.9, 4), 3);
});
