import React, { useState } from 'react';
import {
  AudioLines,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import {
  Ayah,
  LearnerConfig,
  LearnerRuntimeState,
  Sheikh,
  SurahMeta,
  TranslationCode,
} from '../types/quran';
import { formatSeconds } from '../utils/learnerEngine';

interface CarModeViewProps {
  surahMeta: SurahMeta;
  ayahs: Ayah[];
  sheikh: Sheikh;
  translationCode: TranslationCode;
  config: LearnerConfig;
  runtime: LearnerRuntimeState;
  onUpdateConfig: (patch: Partial<LearnerConfig>) => void;
  onTogglePlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onExit: () => void;
}

export const CarModeView: React.FC<CarModeViewProps> = ({
  surahMeta,
  ayahs,
  sheikh,
  translationCode,
  config,
  runtime,
  onUpdateConfig,
  onTogglePlayPause,
  onPrev,
  onNext,
  onReplay,
  onExit,
}) => {
  const [eyesFreeMode, setEyesFreeMode] = useState(false);

  const currentAyahObj =
    ayahs.find((a) => a.numberInSurah === runtime.currentAyah) || ayahs[0];

  const isPlaying =
    runtime.phase === 'sheikh_reciting' ||
    runtime.phase === 'user_turn' ||
    runtime.phase === 'loading';

  const cycleMultiplier = () => {
    const order: Array<1 | 1.25 | 1.5 | 2> = [1, 1.25, 1.5, 2];
    const next = order[(order.indexOf(config.multiplier) + 1) % order.length];
    onUpdateConfig({ enabled: true, pauseMode: 'proportional', multiplier: next });
  };

  return (
    <div
      data-testid="car-mode-view"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#070B09] text-[#F2F6F3] p-5 sm:p-8"
    >
      {/* Top Dashboard Strip */}
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#0E1813]">
            <img
              src="/src/assets/images/hafidhni_car_artwork_1796636656134.jpg"
              alt="حفظني CarPlay Artwork"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-lg font-bold">
              {surahMeta.transliteration} ({surahMeta.arabicName}) · Ayah{' '}
              <span className="font-mono-tabular">
                {runtime.currentAyah}/{surahMeta.totalAyahs}
              </span>
            </div>
            <div className="truncate text-sm text-[#98A69D]">
              {sheikh.name} · CarPlay / Android Auto Voice-First Classroom
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onExit}
          aria-label="Exit Car Mode"
          className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20 whitespace-nowrap shrink-0"
        >
          <X className="h-5 w-5" aria-hidden="true" />
          <span>Exit Drive Mode</span>
        </button>
      </div>

      {/* Center Stage: Glanceable Ayah / Eyes-Free Voice Classroom */}
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-6 text-center">
        <div
          aria-live="polite"
          className={`mb-5 rounded-2xl border px-6 py-3 text-base font-bold ${
            runtime.phase === 'user_turn'
              ? 'border-[#E8C67A] bg-[#D9A74A]/20 text-[#F7DFA4]'
              : runtime.phase === 'sheikh_reciting'
                ? 'border-[#22A87E] bg-[#22A87E]/20 text-[#9DF2D5]'
                : 'border-white/15 bg-white/5 text-[#C8D3CC]'
          }`}
        >
          {runtime.phase === 'user_turn' && (
            <span className="font-mono-tabular text-xl">
              Your Turn — Recite Now ({formatSeconds(runtime.pauseRemainingSeconds)})
              {runtime.isListeningVoice ? ' · Listening' : ''}
            </span>
          )}
          {runtime.phase === 'sheikh_reciting' && 'Sheikh Reciting — Listen Carefully'}
          {runtime.phase === 'loading' && 'Loading Ayah Audio...'}
          {runtime.phase === 'paused' && 'Paused — Tap Play or Press Steering Button'}
          {runtime.phase === 'idle' && 'Drive Mode Ready — Tap Play to Start Learner'}
        </div>

        {runtime.lastCheckResult && (
          <div className="mb-5 text-sm font-semibold text-[#9DF2D5]">
            Voice Check ({runtime.lastCheckResult.ayahKey}):{' '}
            <span className="font-mono-tabular">
              {runtime.lastCheckResult.confidencePercent}%
            </span>{' '}
            match ·{' '}
            {runtime.lastCheckResult.verdict === 'continue'
              ? 'Continue'
              : 'Repeat Recommended'}
          </div>
        )}

        {eyesFreeMode ? (
          <div
            data-testid="car-eyes-free-panel"
            className="max-w-lg rounded-2xl border border-white/15 bg-white/5 px-8 py-8"
          >
            <EyeOff className="mx-auto h-10 w-10 text-[#22A87E]" aria-hidden="true" />
            <div className="mt-3 text-lg font-bold text-white">
              Eyes-Free Audio Classroom Active
            </div>
            <p className="mt-2 text-sm text-[#B6C4BB]">
              Verse text is hidden for safe driving. Listen to the chime, recite aloud, or use steering-wheel controls and voice commands (&ldquo;repeat&rdquo;, &ldquo;next&rdquo;, &ldquo;pause&rdquo;).
            </p>
          </div>
        ) : (
          currentAyahObj && (
            <div data-testid="car-reading-text">
              <p
                dir="rtl"
                lang="ar"
                className="font-arabic text-3xl sm:text-5xl leading-[2.1] text-white"
              >
                {currentAyahObj.arabicText}
              </p>
              <p className="mt-5 max-w-2xl text-base sm:text-lg text-[#B6C4BB]">
                {currentAyahObj.translations[translationCode] ||
                  currentAyahObj.translations.en}
              </p>
            </div>
          )
        )}
      </div>

      {/* Bottom Oversized Driving Controls */}
      <div className="mx-auto w-full max-w-4xl space-y-4 border-t border-white/10 pt-5">
        <div className="grid grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous Ayah"
            className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-[#121B16] text-white active:scale-[0.98] hover:bg-[#1B2821]"
          >
            <SkipBack className="h-7 w-7" aria-hidden="true" />
            <span className="text-xs font-semibold">Previous</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl bg-[#22A87E] text-[#06140F] active:scale-[0.98] hover:bg-[#29BD8E]"
          >
            {isPlaying ? (
              <Pause className="h-8 w-8" aria-hidden="true" />
            ) : (
              <Play className="h-8 w-8" aria-hidden="true" />
            )}
            <span className="text-xs font-bold">{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={onReplay}
            aria-label="Replay Ayah"
            className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-[#121B16] text-white active:scale-[0.98] hover:bg-[#1B2821]"
          >
            <RotateCcw className="h-7 w-7" aria-hidden="true" />
            <span className="text-xs font-semibold">Replay</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next Ayah"
            className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-[#121B16] text-white active:scale-[0.98] hover:bg-[#1B2821]"
          >
            <SkipForward className="h-7 w-7" aria-hidden="true" />
            <span className="text-xs font-semibold">Next</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => onUpdateConfig({ enabled: !config.enabled })}
            className="min-h-[48px] rounded-xl border border-white/15 bg-[#121B16] px-4 text-sm font-semibold text-white hover:bg-[#1B2821]"
          >
            Learner: {config.enabled ? 'On' : 'Continuous'}
          </button>

          <button
            type="button"
            aria-pressed={config.voiceCheckEnabled}
            onClick={() => onUpdateConfig({ voiceCheckEnabled: !config.voiceCheckEnabled })}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${
              config.voiceCheckEnabled
                ? 'border-[#22A87E] bg-[#22A87E]/20 text-[#9DF2D5]'
                : 'border-white/15 bg-[#121B16] text-white hover:bg-[#1B2821]'
            }`}
          >
            <AudioLines className="h-4 w-4" aria-hidden="true" />
            <span>Voice Check: {config.voiceCheckEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            aria-pressed={eyesFreeMode}
            onClick={() => setEyesFreeMode((v) => !v)}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${
              eyesFreeMode
                ? 'border-[#E8C67A] bg-[#D9A74A]/20 text-[#F7DFA4]'
                : 'border-white/15 bg-[#121B16] text-white hover:bg-[#1B2821]'
            }`}
          >
            <EyeOff className="h-4 w-4" aria-hidden="true" />
            <span>{eyesFreeMode ? 'Eyes-Free: On (Text Hidden)' : 'Eyes-Free Mode'}</span>
          </button>

          <button
            type="button"
            onClick={cycleMultiplier}
            className="font-mono-tabular min-h-[48px] rounded-xl border border-white/15 bg-[#121B16] px-4 text-sm font-semibold text-[#E8C67A] hover:bg-[#1B2821]"
          >
            Pause: {config.multiplier}x · {config.repeatPerAyah}x
          </button>
        </div>
      </div>
    </div>
  );
};
