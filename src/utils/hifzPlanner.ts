import { AyahProgressRecord, AyahStrength, KhatmPlanState } from '../types/quran';

export const TOTAL_MADANI_PAGES = 604;

export interface AdaptiveKhatmMetrics {
  remainingPages: number;
  remainingDays: number;
  recommendedPagesPerDay: number;
  percentComplete: number;
  statusLabel: string;
}

/**
 * Adaptive Khatm planner: recalibrates gently when days are missed,
 * with zero guilt or punishing streak resets.
 */
export function computeAdaptiveKhatmMetrics(plan: KhatmPlanState): AdaptiveKhatmMetrics {
  const safeTarget = Math.max(1, plan.targetDays);
  const clampedPages = Math.max(0, Math.min(TOTAL_MADANI_PAGES, plan.pagesCompleted));
  const remainingPages = TOTAL_MADANI_PAGES - clampedPages;
  const effectiveDaysLeft = Math.max(1, safeTarget - plan.daysElapsed);
  const recommendedPagesPerDay =
    remainingPages === 0
      ? 0
      : Number(Math.max(1, remainingPages / effectiveDaysLeft).toFixed(1));
  const percentComplete = Math.round((clampedPages / TOTAL_MADANI_PAGES) * 100);

  let statusLabel = 'Steady Pace';
  if (remainingPages === 0) {
    statusLabel = 'Khatm Completed';
  } else if (plan.missedDays > 0) {
    statusLabel = `Recalibrated smoothly across ${effectiveDaysLeft} remaining days`;
  }

  return {
    remainingPages,
    remainingDays: effectiveDaysLeft,
    recommendedPagesPerDay,
    percentComplete,
    statusLabel,
  };
}

/**
 * Updates spaced-repetition strength for an Ayah based on recitation outcome or manual rating.
 */
export function updateAyahProgress(
  existing: AyahProgressRecord | undefined,
  surahNumber: number,
  ayahNumber: number,
  outcome: 'strong' | 'review' | 'slip',
  missedWords: string[] = [],
  nowMs: number = Date.now()
): AyahProgressRecord {
  const key = `${surahNumber}:${ayahNumber}`;
  const prevInterval = existing?.intervalDays ?? 1;
  const prevEase = existing?.easeFactor ?? 2.3;
  const prevSlips = existing?.slipUps ?? 0;

  let intervalDays = prevInterval;
  let easeFactor = prevEase;
  let strength: AyahStrength = 'learning';
  let slipUps = prevSlips;

  if (outcome === 'strong') {
    intervalDays = existing ? Math.max(2, Math.round(prevInterval * prevEase)) : 3;
    easeFactor = Math.min(2.8, Number((prevEase + 0.1).toFixed(2)));
    strength = intervalDays >= 6 ? 'strong' : 'learning';
  } else if (outcome === 'review') {
    intervalDays = 1;
    easeFactor = Math.max(1.5, Number((prevEase - 0.1).toFixed(2)));
    strength = 'review';
  } else {
    // Slip-up flagged from recitation check
    intervalDays = 0.5;
    easeFactor = Math.max(1.3, Number((prevEase - 0.2).toFixed(2)));
    strength = 'review';
    slipUps = prevSlips + 1;
  }

  const nextReviewAt = nowMs + intervalDays * 24 * 60 * 60 * 1000;

  return {
    key,
    surahNumber,
    ayahNumber,
    strength,
    intervalDays,
    easeFactor,
    slipUps,
    missedWords,
    lastReviewedAt: nowMs,
    nextReviewAt,
  };
}

export function getDueRevisionQueue(
  records: Record<string, AyahProgressRecord>,
  nowMs: number = Date.now()
): AyahProgressRecord[] {
  return Object.values(records)
    .filter((r) => r.strength === 'review' || r.nextReviewAt <= nowMs)
    .sort((a, b) => {
      if (a.strength === 'review' && b.strength !== 'review') return -1;
      if (b.strength === 'review' && a.strength !== 'review') return 1;
      return b.slipUps - a.slipUps || a.nextReviewAt - b.nextReviewAt;
    });
}
