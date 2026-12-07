import React, { useState } from 'react';
import {
  AudioLines,
  Bell,
  BellOff,
  Mic,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { LearnerConfig, LearnerRuntimeState, Sheikh, SurahMeta, UiLanguage } from '../types/quran';
import { formatSeconds } from '../utils/learnerEngine';
import { t } from '../utils/i18n';

interface LearnerControlDeckProps {
  uiLanguage?: UiLanguage;
  surahMeta: SurahMeta;
  sheikh: Sheikh;
  config: LearnerConfig;
  runtime: LearnerRuntimeState;
  recordingsByAyah: Record<number, string>;
  recordingError: string | null;
  voiceNotice: string | null;
  liveTranscript: string;
  compareStatus: 'idle' | 'playing_user' | 'ab_sheikh' | 'ab_user';
  onUpdateConfig: (patch: Partial<LearnerConfig>) => void;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onSubmitVoiceTranscript: (transcript: string) => void;
  onPlayUserRecording: (ayahNumber: number) => void;
  onRunSideBySideCompare: (ayahNumber: number) => void;
  onClearRecording: (ayahNumber: number) => void;
}

export const LearnerControlDeck: React.FC<LearnerControlDeckProps> = ({
  uiLanguage = 'en',
  surahMeta,
  sheikh,
  config,
  runtime,
  recordingsByAyah,
  recordingError,
  voiceNotice,
  liveTranscript,
  compareStatus,
  onUpdateConfig,
  onTogglePlayPause,
  onStop,
  onPrev,
  onNext,
  onReplay,
  onSubmitVoiceTranscript,
  onPlayUserRecording,
  onRunSideBySideCompare,
  onClearRecording,
}) => {
  const [manualCheckInput, setManualCheckInput] = useState('');

  const isPlaying =
    runtime.phase === 'sheikh_reciting' ||
    runtime.phase === 'user_turn' ||
    runtime.phase === 'loading';

  const currentRecordingUrl = recordingsByAyah[runtime.currentAyah];

  const progressPct =
    runtime.phase === 'user_turn' && runtime.pauseTotalSeconds > 0
      ? Math.max(
          0,
          Math.min(
            100,
            ((runtime.pauseTotalSeconds - runtime.pauseRemainingSeconds) /
              runtime.pauseTotalSeconds) *
              100
          )
        )
      : 0;

  return (
    <section
      aria-label="Quran Learner Studio"
      data-testid="learner-deck"
      data-phase={runtime.phase}
      className="rounded-2xl border border-[#E2E6E1] bg-white p-5 sm:p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
    >
      {/* Top Row: Learner Mode Toggle & Transport Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              {t(uiLanguage, 'learnerTitle')}
            </h2>
            <div
              role="group"
              aria-label="Playback Mode"
              className="inline-flex rounded-lg bg-[#EEF1EE] p-1 dark:bg-[#0B110E]"
            >
              <button
                type="button"
                onClick={() => onUpdateConfig({ enabled: true })}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  config.enabled
                    ? 'bg-[#0B5D45] text-white dark:bg-[#22A87E] dark:text-[#07110D]'
                    : 'text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D]'
                }`}
              >
                {t(uiLanguage, 'learnerPauseOn')}
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ enabled: false })}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  !config.enabled
                    ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#1B2620] dark:text-[#EAF0EC]'
                    : 'text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D]'
                }`}
              >
                {t(uiLanguage, 'learnerContinuous')}
              </button>
            </div>
          </div>
          <p className="mt-1 text-sm text-[#4B554E] dark:text-[#98A69D]">
            {config.enabled
              ? 'Plays each Ayah, then pauses automatically so you can recite aloud before advancing.'
              : 'Plays verses continuously without recitation pauses.'}
          </p>
        </div>

        {/* Transport Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous Ayah"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D4DBD5] text-[#131A16] transition-colors hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620]"
          >
            <SkipBack className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            aria-label={isPlaying ? 'Pause Recitation' : 'Start Learner Session'}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B5D45] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D] dark:hover:bg-[#1B8E6A] whitespace-nowrap shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>{t(uiLanguage, 'learnerPause')}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>
                  {runtime.phase === 'paused'
                    ? t(uiLanguage, 'learnerResume')
                    : t(uiLanguage, 'learnerStart')}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReplay}
            aria-label="Replay Current Ayah"
            title="Replay Current Ayah"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D4DBD5] text-[#131A16] transition-colors hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Skip to Next Ayah"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D4DBD5] text-[#131A16] transition-colors hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620]"
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" />
          </button>

          {runtime.phase !== 'idle' && (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop Session"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D4DBD5] text-[#4B554E] transition-colors hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#98A69D] dark:hover:bg-[#1B2620]"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Live Turn Callout Banner */}
      <div
        aria-live="polite"
        className={`mt-4 rounded-xl border p-4 transition-colors ${
          runtime.phase === 'user_turn'
            ? 'border-[#A67C2E]/50 bg-[#A67C2E]/10 dark:border-[#D9A74A]/50 dark:bg-[#D9A74A]/12'
            : runtime.phase === 'sheikh_reciting' || runtime.phase === 'loading'
              ? 'border-[#0B5D45]/40 bg-[#0B5D45]/8 dark:border-[#22A87E]/40 dark:bg-[#22A87E]/10'
              : 'border-[#E2E6E1] bg-[#F6F7F5] dark:border-[#1F2B25] dark:bg-[#0B110E]'
        }`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="font-mono-tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-sm font-semibold text-[#131A16] border border-[#E2E6E1] dark:bg-[#131B17] dark:text-[#EAF0EC] dark:border-[#1F2B25]">
              {runtime.currentAyah}
            </div>
            <div>
              <div className="text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                {runtime.phase === 'user_turn' &&
                  (runtime.isListeningVoice
                    ? 'Your Turn — Listening On-Device for Arabic Recitation...'
                    : runtime.isRecordingUser
                      ? 'Your Turn — Recording Your Recitation...'
                      : 'Your Turn — Recite Aloud Now')}
                {runtime.phase === 'sheikh_reciting' && `Sheikh Reciting — ${sheikh.name}`}
                {runtime.phase === 'loading' && `Loading Ayah ${runtime.currentAyah}...`}
                {runtime.phase === 'paused' && `Paused at Ayah ${runtime.currentAyah}`}
                {runtime.phase === 'idle' &&
                  `Ready · ${surahMeta.transliteration} · Ayah ${runtime.currentAyah}`}
              </div>
              <div className="text-xs text-[#4B554E] dark:text-[#98A69D]">
                Repeat {runtime.currentRepeat} of {config.enabled ? config.repeatPerAyah : 1}
                {' · '}
                Range {config.rangeStart}–{config.rangeEnd}
                {config.chainAccumulation ? ' · Cumulative Chain' : ''}
                {config.recordCompareEnabled ? ' · Record-Compare On' : ''}
                {config.voiceCheckEnabled ? ' · Voice Check On' : ''}
                {runtime.usingSimulatedAudio ? ' · Visual Cadence Timer Active' : ''}
              </div>
            </div>
          </div>

          {runtime.phase === 'user_turn' && (
            <div className="flex items-center gap-3 shrink-0">
              <span
                data-testid="user-turn-countdown"
                className="font-mono-tabular text-2xl font-bold text-[#8A6118] dark:text-[#E8C67A]"
              >
                {formatSeconds(runtime.pauseRemainingSeconds)}
              </span>
              <button
                type="button"
                onClick={onNext}
                className="min-h-[38px] rounded-lg border border-[#A67C2E]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#131A16] hover:bg-[#F6F7F5] dark:bg-[#131B17] dark:text-[#EAF0EC] whitespace-nowrap"
              >
                {runtime.isRecordingUser ? 'Stop & Next' : 'Done Early · Next'}
              </button>
            </div>
          )}
        </div>

        {runtime.phase === 'user_turn' && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              className="h-full bg-[#A67C2E] transition-[width] duration-200 dark:bg-[#D9A74A]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* On-Device Voice Check & Calibrated Confidence Feedback */}
      {(config.voiceCheckEnabled || runtime.lastCheckResult) && (
        <div
          data-testid="voice-check-panel"
          className="mt-3 rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] px-4 py-3 text-xs dark:border-[#1F2B25] dark:bg-[#0B110E]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[#131A16] dark:text-[#EAF0EC]">
              {runtime.lastCheckResult ? (
                <>
                  <span className="font-semibold">
                    Recitation Match ({runtime.lastCheckResult.ayahKey}):{' '}
                    <span className="font-mono-tabular">
                      {runtime.lastCheckResult.confidencePercent}%
                    </span>{' '}
                    Confidence
                  </span>
                  {' · '}
                  <span
                    className={`font-semibold ${
                      runtime.lastCheckResult.verdict === 'continue'
                        ? 'text-[#0B5D45] dark:text-[#22A87E]'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {runtime.lastCheckResult.verdict === 'continue'
                      ? 'Continue'
                      : 'Repeat Recommended'}
                  </span>
                  <span className="text-[#4B554E] dark:text-[#98A69D]">
                    {' '}
                    · Word-match estimate only (not Tajweed certification)
                  </span>
                  {runtime.lastCheckResult.missedWords.length > 0 && (
                    <div className="mt-1 text-amber-700 dark:text-amber-400">
                      Missed words:{' '}
                      <span dir="rtl" lang="ar" className="font-arabic text-sm">
                        {runtime.lastCheckResult.missedWords.join(' ، ')}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <span className="text-[#4B554E] dark:text-[#98A69D]">
                  On-device Voice Check ready: say &ldquo;repeat&rdquo;, &ldquo;next&rdquo;, or &ldquo;pause&rdquo;, or recite the verse during your turn.
                </span>
              )}
              {liveTranscript && (
                <div className="mt-1 text-[#0B5D45] dark:text-[#22A87E]">
                  Heard:{' '}
                  <span dir="rtl" lang="ar" className="font-arabic text-sm">
                    {liveTranscript}
                  </span>
                </div>
              )}
              {voiceNotice && (
                <div className="mt-1 text-amber-700 dark:text-amber-400">{voiceNotice}</div>
              )}
            </div>

            {config.voiceCheckEnabled && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!manualCheckInput.trim()) return;
                  onSubmitVoiceTranscript(manualCheckInput);
                  setManualCheckInput('');
                }}
                className="flex items-center gap-1.5"
              >
                <label htmlFor="manual-voice-check" className="sr-only">
                  Check Arabic recitation text
                </label>
                <input
                  id="manual-voice-check"
                  type="text"
                  dir="rtl"
                  value={manualCheckInput}
                  onChange={(e) => setManualCheckInput(e.target.value)}
                  placeholder="أو اكتب تلاوتك للتحقق..."
                  className="font-arabic min-h-[36px] w-44 rounded-lg border border-[#E2E6E1] bg-white px-2.5 text-xs text-[#131A16] dark:border-[#1F2B25] dark:bg-[#131B17] dark:text-[#EAF0EC]"
                />
                <button
                  type="submit"
                  className="min-h-[36px] rounded-lg border border-[#D4DBD5] bg-white px-2.5 font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#131B17] dark:text-[#EAF0EC]"
                >
                  Verify
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Tajweed Listen-Record-Compare Bar */}
      {(currentRecordingUrl || recordingError || config.recordCompareEnabled) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] px-4 py-3 dark:border-[#1F2B25] dark:bg-[#0B110E]">
          <div className="text-xs text-[#4B554E] dark:text-[#98A69D]">
            {recordingError ? (
              <span className="font-medium text-amber-700 dark:text-amber-400">
                {recordingError}
              </span>
            ) : currentRecordingUrl ? (
              <span className="font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                Tajweed Comparison Ready for Ayah {runtime.currentAyah}
                {compareStatus === 'ab_sheikh' && ' · Playing Sheikh first...'}
                {compareStatus === 'ab_user' && ' · Now playing your recitation...'}
                {compareStatus === 'playing_user' && ' · Playing your recording...'}
              </span>
            ) : (
              <span>
                Listen-Record-Compare active: your voice records automatically during your recitation turn.
              </span>
            )}
          </div>

          {currentRecordingUrl && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onPlayUserRecording(runtime.currentAyah)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4DBD5] bg-white px-3 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#131B17] dark:text-[#EAF0EC]"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Play Mine</span>
              </button>
              <button
                type="button"
                onClick={() => onRunSideBySideCompare(runtime.currentAyah)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0B5D45] px-3 text-xs font-semibold text-white hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D]"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>A/B Compare Tajweed</span>
              </button>
              <button
                type="button"
                onClick={() => onClearRecording(runtime.currentAyah)}
                aria-label={`Clear recording for Ayah ${runtime.currentAyah}`}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[#D4DBD5] text-[#4B554E] hover:text-red-600 dark:border-[#24332C] dark:text-[#98A69D]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Learner Parameter Controls */}
      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#E2E6E1] pt-4 sm:grid-cols-2 xl:grid-cols-4 dark:border-[#1F2B25]">
        {/* Pause Duration Mode */}
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-[#4B554E] dark:text-[#98A69D]">
            <span>Recitation Pause</span>
            <button
              type="button"
              onClick={() =>
                onUpdateConfig({
                  pauseMode: config.pauseMode === 'proportional' ? 'fixed' : 'proportional',
                })
              }
              className="font-semibold text-[#0B5D45] hover:underline dark:text-[#22A87E]"
            >
              {config.pauseMode === 'proportional' ? 'Switch to Fixed' : 'Switch to Auto'}
            </button>
          </div>
          {config.pauseMode === 'proportional' ? (
            <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-lg bg-[#F6F7F5] p-1 dark:bg-[#0B110E]">
              {([1, 1.25, 1.5, 2] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateConfig({ multiplier: m })}
                  className={`font-mono-tabular min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                    config.multiplier === m
                      ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#1B2620] dark:text-[#EAF0EC]'
                      : 'text-[#4B554E] dark:text-[#98A69D]'
                  }`}
                >
                  {m}x
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-lg bg-[#F6F7F5] p-1 dark:bg-[#0B110E]">
              {[5, 8, 12, 18].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onUpdateConfig({ fixedSeconds: sec })}
                  className={`font-mono-tabular min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                    config.fixedSeconds === sec
                      ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#1B2620] dark:text-[#EAF0EC]'
                      : 'text-[#4B554E] dark:text-[#98A69D]'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Repeat Per Ayah */}
        <div>
          <div className="text-xs font-medium text-[#4B554E] dark:text-[#98A69D]">
            Repeat Each Ayah
          </div>
          <div className="mt-1.5 grid grid-cols-5 gap-1 rounded-lg bg-[#F6F7F5] p-1 dark:bg-[#0B110E]">
            {([1, 2, 3, 5, 7] as const).map((rep) => (
              <button
                key={rep}
                type="button"
                onClick={() => onUpdateConfig({ repeatPerAyah: rep })}
                className={`font-mono-tabular min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                  config.repeatPerAyah === rep
                    ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#1B2620] dark:text-[#EAF0EC]'
                    : 'text-[#4B554E] dark:text-[#98A69D]'
                }`}
              >
                {rep}x
              </button>
            ))}
          </div>
        </div>

        {/* Ayah Range Loop */}
        <div>
          <div className="text-xs font-medium text-[#4B554E] dark:text-[#98A69D]">
            Loop Range (Ayah From – To)
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <label htmlFor="range-start" className="sr-only">
              Start Ayah
            </label>
            <select
              id="range-start"
              value={config.rangeStart}
              onChange={(e) => onUpdateConfig({ rangeStart: Number(e.target.value) })}
              className="font-mono-tabular min-h-[42px] flex-1 rounded-lg border border-[#E2E6E1] bg-[#F6F7F5] px-2.5 text-xs font-semibold text-[#131A16] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
            >
              {Array.from({ length: surahMeta.totalAyahs }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  From {n}
                </option>
              ))}
            </select>
            <span className="text-xs text-[#4B554E] dark:text-[#98A69D]">–</span>
            <label htmlFor="range-end" className="sr-only">
              End Ayah
            </label>
            <select
              id="range-end"
              value={config.rangeEnd}
              onChange={(e) => onUpdateConfig({ rangeEnd: Number(e.target.value) })}
              className="font-mono-tabular min-h-[42px] flex-1 rounded-lg border border-[#E2E6E1] bg-[#F6F7F5] px-2.5 text-xs font-semibold text-[#131A16] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
            >
              {Array.from(
                { length: surahMeta.totalAyahs - config.rangeStart + 1 },
                (_, i) => config.rangeStart + i
              ).map((n) => (
                <option key={n} value={n}>
                  To {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cumulative Chain, Record-Compare, Voice Check & Audio Chime */}
        <div>
          <div className="text-xs font-medium text-[#4B554E] dark:text-[#98A69D]">
            Memorization &amp; Voice Check
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={config.recordCompareEnabled}
              onClick={() =>
                onUpdateConfig({
                  recordCompareEnabled: !config.recordCompareEnabled,
                })
              }
              className={`inline-flex min-h-[42px] items-center justify-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                config.recordCompareEnabled
                  ? 'border-[#A67C2E] bg-[#A67C2E]/12 text-[#8A6118] dark:border-[#D9A74A] dark:bg-[#D9A74A]/15 dark:text-[#E8C67A]'
                  : 'border-[#E2E6E1] bg-[#F6F7F5] text-[#4B554E] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#98A69D]'
              }`}
            >
              <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Record</span>
            </button>

            <button
              type="button"
              aria-pressed={config.voiceCheckEnabled}
              onClick={() =>
                onUpdateConfig({
                  voiceCheckEnabled: !config.voiceCheckEnabled,
                })
              }
              className={`inline-flex min-h-[42px] items-center justify-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                config.voiceCheckEnabled
                  ? 'border-[#0B5D45] bg-[#0B5D45]/10 text-[#0B5D45] dark:border-[#22A87E] dark:bg-[#22A87E]/15 dark:text-[#22A87E]'
                  : 'border-[#E2E6E1] bg-[#F6F7F5] text-[#4B554E] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#98A69D]'
              }`}
            >
              <AudioLines className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Voice Check</span>
            </button>

            <button
              type="button"
              aria-pressed={config.chainAccumulation}
              onClick={() =>
                onUpdateConfig({ chainAccumulation: !config.chainAccumulation })
              }
              className={`min-h-[42px] rounded-lg border px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                config.chainAccumulation
                  ? 'border-[#0B5D45] bg-[#0B5D45]/10 text-[#0B5D45] dark:border-[#22A87E] dark:bg-[#22A87E]/15 dark:text-[#22A87E]'
                  : 'border-[#E2E6E1] bg-[#F6F7F5] text-[#4B554E] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#98A69D]'
              }`}
            >
              Chain
            </button>

            <button
              type="button"
              aria-pressed={config.chimeEnabled}
              aria-label={config.chimeEnabled ? 'Mute Turn Chime' : 'Enable Turn Chime'}
              onClick={() => onUpdateConfig({ chimeEnabled: !config.chimeEnabled })}
              className={`flex min-h-[42px] min-w-[40px] items-center justify-center rounded-lg border text-xs font-semibold transition-colors ${
                config.chimeEnabled
                  ? 'border-[#0B5D45] bg-[#0B5D45]/10 text-[#0B5D45] dark:border-[#22A87E] dark:bg-[#22A87E]/15 dark:text-[#22A87E]'
                  : 'border-[#E2E6E1] bg-[#F6F7F5] text-[#4B554E] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#98A69D]'
              }`}
            >
              {config.chimeEnabled ? (
                <Bell className="h-4 w-4" aria-hidden="true" />
              ) : (
                <BellOff className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
