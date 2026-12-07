import test from 'node:test';
import assert from 'node:assert/strict';
import { buildShareProgressSummary, evaluateTrophies } from './trophies';
import { UI_STRINGS } from './i18n';

test('evaluateTrophies returns 0 unlocked for fresh learner', () => {
  const trophies = evaluateTrophies({
    ayahProgress: {},
    pagesCompleted: 0,
    bookmarksCount: 0,
    offlineCount: 0,
  });

  assert.equal(trophies.length, 7);
  assert.equal(trophies.filter((t) => t.unlocked).length, 0);
});

test('evaluateTrophies unlocks milestones accurately at thresholds', () => {
  const ayahProgress: Record<string, any> = {};
  for (let i = 1; i <= 10; i++) {
    ayahProgress[`1:${i}`] = {
      key: `1:${i}`,
      surahNumber: 1,
      ayahNumber: i,
      strength: 'strong',
      intervalDays: 6,
      easeFactor: 2.5,
      slipUps: 0,
      missedWords: [],
      lastReviewedAt: 1000,
      nextReviewAt: 2000,
    };
  }

  const trophies = evaluateTrophies({
    ayahProgress,
    pagesCompleted: 20,
    bookmarksCount: 3,
    offlineCount: 1,
  });

  const unlockedIds = new Set(trophies.filter((t) => t.unlocked).map((t) => t.id));
  assert.ok(unlockedIds.has('first_step'));
  assert.ok(unlockedIds.has('steadfast_ten'));
  assert.ok(unlockedIds.has('khatm_seeker'));
  assert.ok(unlockedIds.has('juz_milestone'));
  assert.ok(!unlockedIds.has('quarter_khatm'));
  assert.ok(unlockedIds.has('verse_curator'));
  assert.ok(unlockedIds.has('offline_traveler'));
});

test('buildShareProgressSummary generates clean English and Arabic summaries', () => {
  const input = {
    ayahProgress: {
      '1:1': {
        key: '1:1',
        surahNumber: 1,
        ayahNumber: 1,
        strength: 'strong' as const,
        intervalDays: 6,
        easeFactor: 2.5,
        slipUps: 0,
        missedWords: [],
        lastReviewedAt: 1000,
        nextReviewAt: 2000,
      },
    },
    pagesCompleted: 12,
    bookmarksCount: 4,
    offlineCount: 2,
  };

  const en = buildShareProgressSummary(input, 'en', 'Amina');
  assert.equal(en.earnedCount, 4);
  assert.equal(en.pagesCompleted, 12);
  assert.match(en.text, /Amina's Quran Study Progress/);
  assert.match(en.text, /12 \/ 604 pages/);

  const ar = buildShareProgressSummary(input, 'ar', 'أمينة');
  assert.equal(ar.earnedCount, 4);
  assert.match(ar.text, /تقدم أمينة في حفظني/);
  assert.match(ar.text, /12 \/ 604 صفحة/);
});

test('UI_STRINGS English and Arabic dictionaries have identical non-empty keys', () => {
  const enKeys = Object.keys(UI_STRINGS.en).sort();
  const arKeys = Object.keys(UI_STRINGS.ar).sort();
  assert.deepEqual(enKeys, arKeys);

  for (const key of enKeys as Array<keyof typeof UI_STRINGS.en>) {
    assert.ok(UI_STRINGS.en[key].trim().length > 0, `Empty EN string for ${key}`);
    assert.ok(UI_STRINGS.ar[key].trim().length > 0, `Empty AR string for ${key}`);
  }
});
