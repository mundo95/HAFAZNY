import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceToNextStep,
  buildLearnerQueue,
  calculatePauseDurationSeconds,
  createInitialRuntimeState,
  DEFAULT_LEARNER_CONFIG,
  estimateVerseDurationSeconds,
  formatSeconds,
  onSheikhRecitationEnded,
  stepBackward,
} from './learnerEngine';
import { getAyahAudioUrls, SHEIKHS } from '../data/sheikhs';

test('calculatePauseDurationSeconds handles proportional and fixed modes', () => {
  const autoCfg = { ...DEFAULT_LEARNER_CONFIG, pauseMode: 'proportional' as const, multiplier: 1.5 as const };
  assert.equal(calculatePauseDurationSeconds(autoCfg, 8), 12);

  const clampedMin = { ...autoCfg, multiplier: 1 as const };
  assert.equal(calculatePauseDurationSeconds(clampedMin, 1), 3);

  const fixedCfg = { ...DEFAULT_LEARNER_CONFIG, pauseMode: 'fixed' as const, fixedSeconds: 10 };
  assert.equal(calculatePauseDurationSeconds(fixedCfg, 4), 10);

  const disabledCfg = { ...DEFAULT_LEARNER_CONFIG, enabled: false };
  assert.equal(calculatePauseDurationSeconds(disabledCfg, 8), 0);
});

test('estimateVerseDurationSeconds scales sensibly with Arabic word count', () => {
  const shortVerse = estimateVerseDurationSeconds('قُلْ هُوَ ٱللَّهُ أَحَدٌ');
  const longVerse = estimateVerseDurationSeconds(
    'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ'
  );
  assert.ok(shortVerse >= 2.5);
  assert.ok(longVerse > shortVerse);
});

test('buildLearnerQueue supports standard ranges and cumulative chaining', () => {
  assert.deepEqual(buildLearnerQueue(2, 5, 7, false), [2, 3, 4, 5]);
  assert.deepEqual(buildLearnerQueue(5, 2, 7, false), [2, 3, 4, 5]);
  assert.deepEqual(buildLearnerQueue(1, 3, 7, true), [1, 1, 2, 1, 2, 3]);
});

test('learner state machine transitions from sheikh reciting to user_turn and repeats', () => {
  const cfg = {
    ...DEFAULT_LEARNER_CONFIG,
    enabled: true,
    pauseMode: 'fixed' as const,
    fixedSeconds: 6,
    repeatPerAyah: 2 as const,
    rangeStart: 1,
    rangeEnd: 3,
  };

  let state = createInitialRuntimeState(cfg, 7, 1);
  assert.equal(state.currentAyah, 1);
  assert.equal(state.currentRepeat, 1);

  // Sheikh finishes Ayah 1 -> enters user_turn for 6s
  state = onSheikhRecitationEnded(state, cfg, 4);
  assert.equal(state.phase, 'user_turn');
  assert.equal(state.pauseRemainingSeconds, 6);

  // User turn finishes -> repeats Ayah 1 (repeat 2 of 2)
  state = advanceToNextStep(state, cfg);
  assert.equal(state.phase, 'sheikh_reciting');
  assert.equal(state.currentAyah, 1);
  assert.equal(state.currentRepeat, 2);

  // Repeat 2 finishes -> advances to Ayah 2 (repeat 1 of 2)
  state = advanceToNextStep(state, cfg);
  assert.equal(state.currentAyah, 2);
  assert.equal(state.currentRepeat, 1);

  // Step backward returns to previous queue index
  state = stepBackward(state);
  assert.equal(state.currentAyah, 1);
});

test('continuous mode skips user_turn and stops at end of Surah', () => {
  const cfg = {
    ...DEFAULT_LEARNER_CONFIG,
    enabled: false,
    rangeStart: 1,
    rangeEnd: 2,
  };
  let state = createInitialRuntimeState(cfg, 2, 1);
  state = onSheikhRecitationEnded(state, cfg, 4);
  assert.equal(state.phase, 'sheikh_reciting');
  assert.equal(state.currentAyah, 2);

  state = onSheikhRecitationEnded(state, cfg, 4);
  assert.equal(state.phase, 'idle');
});

test('getAyahAudioUrls builds zero-padded EveryAyah and fallback URLs', () => {
  const urls = getAyahAudioUrls(SHEIKHS[0], 1, 5, 5);
  assert.equal(urls[0], 'https://everyayah.com/data/Alafasy_128kbps/001005.mp3');
  assert.equal(urls[1], 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/5.mp3');
});

test('formatSeconds outputs tabular timer strings', () => {
  assert.equal(formatSeconds(5), '05s');
  assert.equal(formatSeconds(65), '1:05');
});
