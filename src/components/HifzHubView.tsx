import React, { useMemo } from 'react';
import {
  BookOpen,
  CalendarHeart,
  CheckCircle2,
  Compass,
  GitCompareArrows,
  Play,
  RefreshCw,
  Smartphone,
  Users,
} from 'lucide-react';
import {
  AyahProgressRecord,
  KhatmPlanState,
  LearningPath,
  UiLanguage,
} from '../types/quran';
import { SURAHS_META } from '../data/surahsMeta';
import { BUNDLED_SURAHS } from '../data/bundledSurahs';
import { detectMutashabihat } from '../utils/arabicMatching';
import {
  computeAdaptiveKhatmMetrics,
  TOTAL_MADANI_PAGES,
} from '../utils/hifzPlanner';
import { t } from '../utils/i18n';

interface HifzHubViewProps {
  uiLanguage?: UiLanguage;
  learningPath: LearningPath;
  dueQueue: AyahProgressRecord[];
  khatmPlan: KhatmPlanState;
  onSelectLearningPath: (path: LearningPath) => void;
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
  onMarkAyahStrong: (surahNumber: number, ayahNumber: number) => void;
  onLogKhatmPages: (pages: number) => void;
  onRecalibrateMissedDay: () => void;
  onUpdateKhatmPlan: (patch: Partial<KhatmPlanState>) => void;
  onOpenMobileGuide: () => void;
}

const LEARNING_PATHS: Array<{
  id: LearningPath;
  title: string;
  subtitle: string;
  presetSummary: string;
}> = [
  {
    id: 'hifz',
    title: "Hifz & Muraja'a",
    subtitle: 'Memorize new verses and drill spaced-repetition revision queues.',
    presetSummary: '1.5x pause · 2x repeat',
  },
  {
    id: 'beginner',
    title: 'Beginner (Reading Pace)',
    subtitle: 'Slower recitation speed with longer pauses and transliteration cues.',
    presetSummary: '0.75x audio · 2x pause · 3x repeat',
  },
  {
    id: 'meaning',
    title: 'Understand Words',
    subtitle: 'Tap any Arabic word to inspect root letters alongside attributed translations.',
    presetSummary: '1x pace · Word-level inspection',
  },
];

export const HifzHubView: React.FC<HifzHubViewProps> = ({
  uiLanguage = 'en',
  learningPath,
  dueQueue,
  khatmPlan,
  onSelectLearningPath,
  onJumpToAyah,
  onMarkAyahStrong,
  onLogKhatmPages,
  onRecalibrateMissedDay,
  onUpdateKhatmPlan,
  onOpenMobileGuide,
}) => {
  const mutashabihatPairs = useMemo(
    () => detectMutashabihat(BUNDLED_SURAHS),
    []
  );

  const khatmMetrics = useMemo(
    () => computeAdaptiveKhatmMetrics(khatmPlan),
    [khatmPlan]
  );

  const getSurahName = (num: number) =>
    SURAHS_META.find((s) => s.number === num)?.transliteration ?? `Surah ${num}`;

  return (
    <div className="space-y-6" data-testid="hifz-hub-view">
      {/* Header Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E6E1] bg-white p-6 sm:flex-row sm:items-center sm:justify-between dark:border-[#1F2B25] dark:bg-[#131B17]">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#131A16] dark:text-[#EAF0EC]">
            {t(uiLanguage, 'hifzTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#4B554E] dark:text-[#98A69D]">
            {t(uiLanguage, 'hifzSubtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenMobileGuide}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D4DBD5] bg-[#F6F7F5] px-4 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#0B110E] dark:text-[#EAF0EC] whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-4 w-4 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
          <span>{t(uiLanguage, 'carPlayInfo')}</span>
        </button>
      </div>

      {/* 1. Goal-Based Learning Paths */}
      <section
        aria-label="Learning Paths"
        className="rounded-2xl border border-[#E2E6E1] bg-white p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
      >
        <div className="flex items-center gap-2 text-base font-semibold text-[#131A16] dark:text-[#EAF0EC]">
          <Compass className="h-5 w-5 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
          <h2>Goal-Based Learning Path</h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {LEARNING_PATHS.map((path) => {
            const active = learningPath === path.id;
            return (
              <button
                key={path.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectLearningPath(path.id)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#0B5D45] bg-[#0B5D45]/8 dark:border-[#22A87E] dark:bg-[#22A87E]/12'
                    : 'border-[#E2E6E1] bg-[#F6F7F5] hover:bg-[#EEF1EE] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:hover:bg-[#1B2620]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#131A16] dark:text-[#EAF0EC]">
                      {path.title}
                    </span>
                    {active && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[#0B5D45] dark:text-[#22A87E]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4B554E] dark:text-[#98A69D]">
                    {path.subtitle}
                  </p>
                </div>
                <div className="mt-3 text-[11px] font-semibold text-[#0B5D45] dark:text-[#22A87E]">
                  {path.presetSummary}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 2. Spaced Repetition Revision Queue */}
        <section
          aria-label="Daily Revision Queue"
          data-testid="srs-queue-section"
          className="rounded-2xl border border-[#E2E6E1] bg-white p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-base font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              <BookOpen className="h-5 w-5 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
              <h2>Muraja&apos;a Revision Queue ({dueQueue.length})</h2>
            </div>
          </div>
          <p className="mt-1 text-xs text-[#4B554E] dark:text-[#98A69D]">
            Verses marked &ldquo;Needs Review&rdquo; or flagged with missed words during Voice Check appear here first.
          </p>

          {dueQueue.length === 0 ? (
            <div className="mt-4 rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-5 text-sm text-[#4B554E] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#98A69D]">
              All caught up. Tap any Arabic word in Study mode to mark verses as &ldquo;Needs Review&rdquo;, or enable Voice Check during recitation.
            </div>
          ) : (
            <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {dueQueue.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-3.5 dark:border-[#1F2B25] dark:bg-[#0B110E]"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                      {getSurahName(item.surahNumber)} {item.surahNumber}:{item.ayahNumber}
                    </div>
                    <div className="mt-0.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
                      Strength: {item.strength} · Slip-ups: {item.slipUps}
                    </div>
                    {item.missedWords.length > 0 && (
                      <div className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                        Focus:{' '}
                        <span dir="rtl" lang="ar" className="font-arabic text-sm">
                          {item.missedWords.join(' ، ')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onJumpToAyah(item.surahNumber, item.ayahNumber)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0B5D45] px-3 text-xs font-semibold text-white hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D]"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Practice Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkAyahStrong(item.surahNumber, item.ayahNumber)}
                      className="min-h-[38px] rounded-lg border border-[#D4DBD5] bg-white px-2.5 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#131B17] dark:text-[#EAF0EC]"
                    >
                      Mark Strong
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. Adaptive Khatm Planner + Shared Family Circle */}
        <section
          aria-label="Adaptive Khatm Planner"
          data-testid="khatm-planner-section"
          className="rounded-2xl border border-[#E2E6E1] bg-white p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              <CalendarHeart className="h-5 w-5 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
              <h2>Adaptive Khatm Planner</h2>
            </div>

            <div className="flex items-center gap-1 text-xs">
              {[30, 60, 90].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => onUpdateKhatmPlan({ targetDays: days })}
                  className={`font-mono-tabular min-h-[32px] rounded-lg px-2 font-semibold transition-colors ${
                    khatmPlan.targetDays === days
                      ? 'bg-[#0B5D45] text-white dark:bg-[#22A87E] dark:text-[#07110D]'
                      : 'border border-[#E2E6E1] text-[#4B554E] dark:border-[#1F2B25] dark:text-[#98A69D]'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-4 dark:border-[#1F2B25] dark:bg-[#0B110E]">
            <div className="flex items-baseline justify-between gap-2">
              <div className="font-mono-tabular text-2xl font-bold text-[#131A16] dark:text-[#EAF0EC]">
                {khatmPlan.pagesCompleted} / {TOTAL_MADANI_PAGES}{' '}
                <span className="text-sm font-normal text-[#4B554E] dark:text-[#98A69D]">
                  pages ({khatmMetrics.percentComplete}%)
                </span>
              </div>
              <div className="font-mono-tabular text-xs font-semibold text-[#0B5D45] dark:text-[#22A87E]">
                {khatmMetrics.recommendedPagesPerDay} pages/day target
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <div
                className="h-full bg-[#0B5D45] transition-[width] duration-300 dark:bg-[#22A87E]"
                style={{ width: `${khatmMetrics.percentComplete}%` }}
              />
            </div>

            <div className="mt-2.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
              {khatmMetrics.statusLabel} · {khatmMetrics.remainingDays} days left ·{' '}
              {khatmPlan.missedDays} recalibrated day(s)
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onLogKhatmPages(2)}
                className="min-h-[40px] rounded-xl bg-[#0B5D45] px-4 text-xs font-semibold text-white hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D]"
              >
                +2 Pages Today
              </button>
              <button
                type="button"
                onClick={() => onLogKhatmPages(5)}
                className="min-h-[40px] rounded-xl border border-[#D4DBD5] bg-white px-3 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#131B17] dark:text-[#EAF0EC]"
              >
                +5 Pages
              </button>
              <button
                type="button"
                onClick={onRecalibrateMissedDay}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D4DBD5] bg-white px-3 text-xs font-semibold text-[#4B554E] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#131B17] dark:text-[#98A69D]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Missed a Day — Recalibrate</span>
              </button>
            </div>
          </div>

          {/* Shared Family / Group Khatm Circle */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] px-4 py-3 text-xs dark:border-[#1F2B25] dark:bg-[#0B110E]">
            <div className="flex items-center gap-2 text-[#131A16] dark:text-[#EAF0EC]">
              <Users className="h-4 w-4 text-[#A67C2E] dark:text-[#D9A74A]" aria-hidden="true" />
              <span className="font-semibold">{khatmPlan.groupName}</span>
            </div>
            <div className="font-mono-tabular font-semibold text-[#4B554E] dark:text-[#98A69D]">
              {khatmPlan.groupPagesTotal} pages read together
            </div>
          </div>
        </section>
      </div>

      {/* 4. Mutashabihat (Look-Alike Passages) Trainer */}
      <section
        aria-label="Mutashabihat Trainer"
        data-testid="mutashabihat-section"
        className="rounded-2xl border border-[#E2E6E1] bg-white p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
      >
        <div className="flex items-center gap-2 text-base font-semibold text-[#131A16] dark:text-[#EAF0EC]">
          <GitCompareArrows className="h-5 w-5 text-[#A67C2E] dark:text-[#D9A74A]" aria-hidden="true" />
          <h2>Mutashabihat (Look-Alike Passages) Trainer</h2>
        </div>
        <p className="mt-1 text-xs text-[#4B554E] dark:text-[#98A69D]">
          Spot similar verses across Surahs and drill the exact word differences so you never mix them up while reciting from memory.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {mutashabihatPairs.map((pair) => (
            <div
              key={pair.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-4 dark:border-[#1F2B25] dark:bg-[#0B110E]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0B5D45] dark:text-[#22A87E]">
                  <span>
                    {getSurahName(pair.surahA)} {pair.surahA}:{pair.ayahA} vs{' '}
                    {getSurahName(pair.surahB)} {pair.surahB}:{pair.ayahB}
                  </span>
                  <span className="font-mono-tabular text-[#8A6118] dark:text-[#E8C67A]">
                    {pair.similarity}% similar
                  </span>
                </div>

                <div className="mt-2.5 space-y-2">
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-arabic rounded-lg bg-white px-3 py-2 text-right text-lg text-[#131A16] dark:bg-[#131B17] dark:text-[#EAF0EC]"
                  >
                    {pair.textA}
                  </p>
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-arabic rounded-lg bg-white px-3 py-2 text-right text-lg text-[#131A16] dark:bg-[#131B17] dark:text-[#EAF0EC]"
                  >
                    {pair.textB}
                  </p>
                </div>

                <p className="mt-2 text-xs text-[#4B554E] dark:text-[#98A69D]">
                  {pair.diffNote}
                </p>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onJumpToAyah(pair.surahA, pair.ayahA)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0B5D45] px-3 text-xs font-semibold text-white hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Drill {pair.surahA}:{pair.ayahA}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToAyah(pair.surahB, pair.ayahB)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4DBD5] bg-white px-3 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#131B17] dark:text-[#EAF0EC]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Drill {pair.surahB}:{pair.ayahB}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
