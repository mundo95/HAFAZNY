import { LearnerConfig, LearnerRuntimeState } from '../types/quran';

export const DEFAULT_LEARNER_CONFIG: LearnerConfig = {
  enabled: true,
  pauseMode: 'proportional',
  multiplier: 1.5,
  fixedSeconds: 8,
  repeatPerAyah: 2,
  chainAccumulation: false,
  rangeStart: 1,
  rangeEnd: 7,
  chimeEnabled: true,
  playbackRate: 1,
  recordCompareEnabled: false,
  voiceCheckEnabled: false,
};

/**
 * Estimates recitation time in seconds from Arabic text word count
 * when exact audio duration is unavailable (e.g. visual fallback timer).
 */
export function estimateVerseDurationSeconds(arabicText: string): number {
  const words = arabicText.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2.5, Math.min(28, Number((words * 0.75 + 1.2).toFixed(1))));
}

/**
 * Computes proportional active word index for word-level highlighting during playback.
 */
export function computeActiveWordIndex(
  arabicText: string,
  elapsedSeconds: number,
  totalDurationSeconds: number
): number {
  const words = arabicText.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0 || totalDurationSeconds <= 0) return -1;
  const ratio = Math.max(0, Math.min(0.999, elapsedSeconds / totalDurationSeconds));
  return Math.floor(ratio * words.length);
}

/**
 * Calculates how many seconds the user receives to recite after the Sheikh finishes.
 */
export function calculatePauseDurationSeconds(
  config: LearnerConfig,
  audioDurationSeconds: number,
  arabicText = ''
): number {
  if (!config.enabled) {
    return 0;
  }
  if (config.pauseMode === 'fixed') {
    return Math.max(2, Math.min(60, Math.round(config.fixedSeconds)));
  }
  const baseDuration =
    Number.isFinite(audioDurationSeconds) && audioDurationSeconds > 0.5
      ? audioDurationSeconds
      : estimateVerseDurationSeconds(arabicText);
  const scaled = Math.round(baseDuration * config.multiplier);
  return Math.max(3, Math.min(60, scaled));
}

/**
 * Builds the sequence of Ayah numbers for a memorization session.
 * When chainAccumulation (الربط) is enabled: [1, 1, 2, 1, 2, 3, ...]
 * capped reasonably for long ranges so queues remain manageable.
 */
export function buildLearnerQueue(
  rangeStart: number,
  rangeEnd: number,
  totalAyahs: number,
  chainAccumulation: boolean
): number[] {
  const safeTotal = Math.max(1, totalAyahs);
  const start = Math.max(1, Math.min(safeTotal, Math.min(rangeStart, rangeEnd)));
  const end = Math.max(start, Math.min(safeTotal, Math.max(rangeStart, rangeEnd)));

  if (!chainAccumulation) {
    const queue: number[] = [];
    for (let a = start; a <= end; a++) {
      queue.push(a);
    }
    return queue;
  }

  const queue: number[] = [];
  const maxWindow = 10;
  for (let frontier = start; frontier <= end; frontier++) {
    const windowStart = Math.max(start, frontier - maxWindow + 1);
    for (let a = windowStart; a <= frontier; a++) {
      queue.push(a);
    }
  }
  return queue;
}

export function createInitialRuntimeState(
  config: LearnerConfig,
  totalAyahs: number,
  startFromAyah?: number
): LearnerRuntimeState {
  const queue = buildLearnerQueue(
    config.rangeStart,
    config.rangeEnd,
    totalAyahs,
    config.chainAccumulation
  );
  const initialIndex = startFromAyah
    ? Math.max(0, queue.indexOf(startFromAyah))
    : 0;
  const currentAyah = queue[initialIndex] ?? 1;

  return {
    phase: 'idle',
    queue,
    queueIndex: initialIndex,
    currentAyah,
    currentRepeat: 1,
    pauseTotalSeconds: 0,
    pauseRemainingSeconds: 0,
    usingSimulatedAudio: false,
    isRecordingUser: false,
    isListeningVoice: false,
    activeWordIndex: -1,
    lastCheckResult: null,
  };
}

/**
 * Computes the next state after the Sheikh finishes reciting the current Ayah.
 */
export function onSheikhRecitationEnded(
  state: LearnerRuntimeState,
  config: LearnerConfig,
  audioDurationSeconds: number,
  arabicText = ''
): LearnerRuntimeState {
  if (!config.enabled) {
    return advanceToNextStep(state, config);
  }

  const pauseSeconds = calculatePauseDurationSeconds(
    config,
    audioDurationSeconds,
    arabicText
  );

  if (pauseSeconds <= 0) {
    return advanceToNextStep(state, config);
  }

  return {
    ...state,
    phase: 'user_turn',
    pauseTotalSeconds: pauseSeconds,
    pauseRemainingSeconds: pauseSeconds,
  };
}

/**
 * Advances either the repeat counter on the current queue step or moves to the next Ayah in queue.
 */
export function advanceToNextStep(
  state: LearnerRuntimeState,
  config: LearnerConfig
): LearnerRuntimeState {
  const repeatsAllowed = config.enabled ? config.repeatPerAyah : 1;
  if (state.currentRepeat < repeatsAllowed) {
    return {
      ...state,
      phase: 'sheikh_reciting',
      currentRepeat: state.currentRepeat + 1,
      pauseTotalSeconds: 0,
      pauseRemainingSeconds: 0,
    };
  }

  const nextIndex = state.queueIndex + 1;
  if (nextIndex < state.queue.length) {
    return {
      ...state,
      phase: 'sheikh_reciting',
      queueIndex: nextIndex,
      currentAyah: state.queue[nextIndex],
      currentRepeat: 1,
      pauseTotalSeconds: 0,
      pauseRemainingSeconds: 0,
    };
  }

  // Loop back to the beginning of the queue if Learner Mode is active, else stop cleanly
  if (config.enabled && state.queue.length > 0) {
    return {
      ...state,
      phase: 'sheikh_reciting',
      queueIndex: 0,
      currentAyah: state.queue[0],
      currentRepeat: 1,
      pauseTotalSeconds: 0,
      pauseRemainingSeconds: 0,
    };
  }

  return {
    ...state,
    phase: 'idle',
    pauseTotalSeconds: 0,
    pauseRemainingSeconds: 0,
  };
}

export function stepBackward(state: LearnerRuntimeState): LearnerRuntimeState {
  const prevIndex = Math.max(0, state.queueIndex - 1);
  return {
    ...state,
    phase: 'sheikh_reciting',
    queueIndex: prevIndex,
    currentAyah: state.queue[prevIndex] ?? state.currentAyah,
    currentRepeat: 1,
    pauseTotalSeconds: 0,
    pauseRemainingSeconds: 0,
  };
}

export function formatSeconds(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  if (mins > 0) {
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(secs).padStart(2, '0')}s`;
}
