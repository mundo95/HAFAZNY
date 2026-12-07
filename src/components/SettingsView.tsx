import React, { useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Cloud,
  CloudOff,
  Compass,
  Copy,
  Download,
  HardDriveDownload,
  ImageDown,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Share2,
  Sparkles,
  Sun,
  Trophy,
} from 'lucide-react';
import { TRANSLATION_LANGUAGES } from '../data/surahsMeta';
import {
  AyahProgressRecord,
  KhatmPlanState,
  TranslationCode,
  TrophyStatus,
  UiLanguage,
} from '../types/quran';
import { useFirebase } from '../contexts/FirebaseContext';
import { t } from '../utils/i18n';
import { buildShareProgressSummary, evaluateTrophies } from '../utils/trophies';

interface SettingsViewProps {
  uiLanguage: UiLanguage;
  darkMode: boolean;
  translationCode: TranslationCode;
  showTransliteration: boolean;
  audioOnlyCues: boolean;
  arabicFontSize: number;
  ayahProgress: Record<string, AyahProgressRecord>;
  khatmPlan: KhatmPlanState;
  bookmarksCount: number;
  offlineCount: number;
  onChangeUiLanguage: (lang: UiLanguage) => void;
  onToggleDarkMode: () => void;
  onChangeTranslation: (code: TranslationCode) => void;
  onToggleTransliteration: () => void;
  onToggleAudioCues: () => void;
  onChangeArabicFontSize: (size: number) => void;
  onManualSync: () => Promise<void>;
  onOpenOffline: () => void;
}

function getTrophyIcon(id: TrophyStatus['id']) {
  switch (id) {
    case 'first_step':
      return Sparkles;
    case 'steadfast_ten':
      return Award;
    case 'khatm_seeker':
      return Compass;
    case 'juz_milestone':
      return BookOpen;
    case 'quarter_khatm':
      return Trophy;
    case 'verse_curator':
      return Bookmark;
    case 'offline_traveler':
      return HardDriveDownload;
  }
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  uiLanguage,
  darkMode,
  translationCode,
  showTransliteration,
  audioOnlyCues,
  arabicFontSize,
  ayahProgress,
  khatmPlan,
  bookmarksCount,
  offlineCount,
  onChangeUiLanguage,
  onToggleDarkMode,
  onChangeTranslation,
  onToggleTransliteration,
  onToggleAudioCues,
  onChangeArabicFontSize,
  onManualSync,
  onOpenOffline,
}) => {
  const {
    user,
    authBusy,
    authError,
    syncStatus,
    lastSyncedAt,
    signInWithGoogle,
    signOutUser,
  } = useFirebase();

  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const trophyInput = useMemo(
    () => ({
      ayahProgress,
      pagesCompleted: khatmPlan.pagesCompleted,
      bookmarksCount,
      offlineCount,
    }),
    [ayahProgress, khatmPlan.pagesCompleted, bookmarksCount, offlineCount]
  );

  const trophies = useMemo(() => evaluateTrophies(trophyInput), [trophyInput]);
  const shareSummary = useMemo(
    () => buildShareProgressSummary(trophyInput, uiLanguage, user?.displayName),
    [trophyInput, uiLanguage, user?.displayName]
  );

  const copyTextSafe = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fall through to textarea fallback
    }
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', '');
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(el);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopySummary = async () => {
    const ok = await copyTextSafe(shareSummary.text);
    if (ok) {
      setShareFeedback(t(uiLanguage, 'copiedNotice'));
      setTimeout(() => setShareFeedback(null), 3500);
    }
  };

  const handleShareProgress = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'حفظني — Hafizni Progress',
          text: shareSummary.text,
        });
        setShareFeedback(t(uiLanguage, 'sharedNotice'));
        setTimeout(() => setShareFeedback(null), 3500);
        return;
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') {
          return;
        }
      }
    }
    await handleCopySummary();
  };

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Deep emerald gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, '#092B20');
    grad.addColorStop(1, '#0F523D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    // Subtle geometric border
    ctx.strokeStyle = 'rgba(217, 167, 74, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 1144, 574);

    // Brand Title
    ctx.fillStyle = '#F4E3B8';
    ctx.font = 'bold 54px serif';
    ctx.fillText('حفظني  ·  Hafizni', 72, 110);

    ctx.fillStyle = '#DCE8E1';
    ctx.font = '600 28px sans-serif';
    const subtitle = user?.displayName
      ? `${user.displayName} — Quran Memorization & Khatm Milestone`
      : 'Quran Memorization & Khatm Milestone';
    ctx.fillText(subtitle, 72, 162);

    // 4 Stat boxes
    const stats = [
      { label: 'Khatm Pages', value: `${shareSummary.pagesCompleted} / 604` },
      { label: 'Strong Ayahs', value: `${shareSummary.strongAyahsCount}` },
      { label: 'Saved Verses', value: `${shareSummary.bookmarksCount}` },
      { label: 'Trophies Earned', value: `${shareSummary.earnedCount} / ${shareSummary.totalCount}` },
    ];

    stats.forEach((st, idx) => {
      const x = 72 + idx * 270;
      const y = 230;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(x, y, 245, 160);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, 245, 160);

      ctx.fillStyle = '#F4E3B8';
      ctx.font = 'bold 42px monospace';
      ctx.fillText(st.value, x + 22, y + 78);

      ctx.fillStyle = '#C8DAD0';
      ctx.font = '500 20px sans-serif';
      ctx.fillText(st.label, x + 22, y + 124);
    });

    // Footer note
    ctx.fillStyle = '#A8C4B5';
    ctx.font = '500 22px sans-serif';
    ctx.fillText(
      `Khatm Completion: ${shareSummary.khatmPercent}% · Steady progress without pressure`,
      72,
      475
    );

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hafizni-progress.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setShareFeedback(t(uiLanguage, 'cardDownloadedNotice'));
    setTimeout(() => setShareFeedback(null), 3500);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6" data-testid="settings-view">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E6E1] bg-white p-6 sm:flex-row sm:items-center sm:justify-between dark:border-[#1F2B25] dark:bg-[#131B17]">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#131A16] dark:text-[#EAF0EC]">
            {t(uiLanguage, 'settingsTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#4B554E] dark:text-[#98A69D]">
            {t(uiLanguage, 'settingsSubtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenOffline}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D4DBD5] bg-[#F6F7F5] px-4 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#0B110E] dark:text-[#EAF0EC] whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
          <span>{t(uiLanguage, 'openOfflineLibrary')}</span>
        </button>
      </div>

      {/* 1. Account & Cloud Sync */}
      <section
        aria-label={t(uiLanguage, 'accountSectionTitle')}
        data-testid="account-sync-section"
        className="rounded-2xl border border-[#E2E6E1] bg-white p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-base font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              {user ? (
                <Cloud className="h-5 w-5 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
              ) : (
                <CloudOff className="h-5 w-5 text-[#4B554E] dark:text-[#98A69D]" aria-hidden="true" />
              )}
              <h2>{t(uiLanguage, 'accountSectionTitle')}</h2>
            </div>
            <p className="mt-1 text-xs text-[#4B554E] dark:text-[#98A69D]">
              {t(uiLanguage, 'accountSectionDesc')}
            </p>
          </div>

          {!user ? (
            <button
              type="button"
              data-testid="google-signin-btn"
              disabled={authBusy}
              onClick={signInWithGoogle}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0B5D45] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#084734] disabled:opacity-60 dark:bg-[#22A87E] dark:text-[#07110D] whitespace-nowrap shrink-0"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {authBusy ? t(uiLanguage, 'signingIn') : t(uiLanguage, 'signInGoogle')}
              </span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={syncStatus === 'syncing'}
                onClick={onManualSync}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D4DBD5] bg-[#F6F7F5] px-3.5 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] disabled:opacity-60 dark:border-[#24332C] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {syncStatus === 'syncing'
                    ? t(uiLanguage, 'syncing')
                    : t(uiLanguage, 'syncNow')}
                </span>
              </button>

              <button
                type="button"
                disabled={authBusy}
                onClick={signOutUser}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D4DBD5] px-3.5 text-xs font-semibold text-[#4B554E] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#98A69D] dark:hover:bg-[#1B2620]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t(uiLanguage, 'signOut')}</span>
              </button>
            </div>
          )}
        </div>

        {user ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-4 dark:border-[#1F2B25] dark:bg-[#0B110E]">
            <div className="flex items-center gap-3 min-w-0">
              {user.photoURL && !avatarFailed ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Learner avatar'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-11 w-11 rounded-full object-cover border border-[#D4DBD5] dark:border-[#24332C]"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0B5D45] text-sm font-bold text-white dark:bg-[#22A87E] dark:text-[#07110D]">
                  {(user.displayName || user.email || 'H')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                  {user.displayName || 'Hafizni Learner'}
                </div>
                <div className="truncate text-xs text-[#4B554E] dark:text-[#98A69D]">
                  {user.email}
                </div>
              </div>
            </div>

            <div className="text-xs font-medium text-[#0B5D45] dark:text-[#22A87E]">
              {syncStatus === 'synced' && lastSyncedAt
                ? `${t(uiLanguage, 'syncedSuccess')} · ${new Date(lastSyncedAt).toLocaleTimeString()}`
                : syncStatus === 'error'
                  ? 'Cloud sync paused (saved locally)'
                  : 'Connected to Cloud Sync'}
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] px-4 py-3 text-xs text-[#4B554E] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#98A69D]">
            {t(uiLanguage, 'localOnlyNotice')}
          </div>
        )}

        {authError && (
          <div
            role="status"
            className="mt-3 rounded-xl border border-amber-600/30 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
          >
            {authError}
          </div>
        )}
      </section>

      {/* 2. Language, Appearance & Study Preferences */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-label={t(uiLanguage, 'appearanceSectionTitle')}
          className="rounded-2xl border border-[#E2E6E1] bg-white p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
        >
          <h2 className="font-display text-lg font-semibold text-[#131A16] dark:text-[#EAF0EC]">
            {t(uiLanguage, 'appearanceSectionTitle')}
          </h2>

          <div className="mt-4 space-y-5">
            {/* App Interface Language */}
            <div>
              <div className="text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                {t(uiLanguage, 'uiLanguageLabel')}
              </div>
              <p className="mt-0.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
                {t(uiLanguage, 'uiLanguageDesc')}
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl bg-[#F6F7F5] p-1.5 dark:bg-[#0B110E]">
                <button
                  type="button"
                  data-testid="lang-en"
                  aria-pressed={uiLanguage === 'en'}
                  onClick={() => onChangeUiLanguage('en')}
                  className={`min-h-[42px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                    uiLanguage === 'en'
                      ? 'bg-[#0B5D45] text-white dark:bg-[#22A87E] dark:text-[#07110D]'
                      : 'text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D]'
                  }`}
                >
                  {t(uiLanguage, 'langEnglish')}
                </button>
                <button
                  type="button"
                  data-testid="lang-ar"
                  aria-pressed={uiLanguage === 'ar'}
                  onClick={() => onChangeUiLanguage('ar')}
                  className={`min-h-[42px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                    uiLanguage === 'ar'
                      ? 'bg-[#0B5D45] text-white dark:bg-[#22A87E] dark:text-[#07110D]'
                      : 'text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D]'
                  }`}
                >
                  {t(uiLanguage, 'langArabic')}
                </button>
              </div>
            </div>

            {/* Dark Mode Toggle */}
            <div className="flex items-center justify-between gap-4 border-t border-[#E2E6E1] pt-4 dark:border-[#1F2B25]">
              <div>
                <div className="text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                  {t(uiLanguage, 'darkModeLabel')}
                </div>
                <p className="mt-0.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
                  {t(uiLanguage, 'darkModeDesc')}
                </p>
              </div>

              <button
                type="button"
                data-testid="settings-dark-toggle"
                aria-pressed={darkMode}
                onClick={onToggleDarkMode}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  darkMode
                    ? 'border-[#22A87E] bg-[#22A87E]/15 text-[#22A87E]'
                    : 'border-[#D4DBD5] bg-[#F6F7F5] text-[#131A16] hover:bg-[#EEF1EE]'
                }`}
              >
                {darkMode ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {darkMode
                    ? t(uiLanguage, 'darkModeOn')
                    : t(uiLanguage, 'darkModeOff')}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Study & Recitation Defaults */}
        <section
          aria-label={t(uiLanguage, 'studyPrefsSectionTitle')}
          className="rounded-2xl border border-[#E2E6E1] bg-white p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
        >
          <h2 className="font-display text-lg font-semibold text-[#131A16] dark:text-[#EAF0EC]">
            {t(uiLanguage, 'studyPrefsSectionTitle')}
          </h2>

          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="settings-translation-select"
                className="text-sm font-medium text-[#131A16] dark:text-[#EAF0EC]"
              >
                {t(uiLanguage, 'defaultTranslationLabel')}
              </label>
              <select
                id="settings-translation-select"
                value={translationCode}
                onChange={(e) =>
                  onChangeTranslation(e.target.value as TranslationCode)
                }
                className="min-h-[40px] max-w-[180px] sm:max-w-none rounded-xl border border-[#D4DBD5] bg-[#F6F7F5] px-3 text-xs font-semibold text-[#131A16] dark:border-[#24332C] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
              >
                {TRANSLATION_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeLabel} ({lang.label})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#E2E6E1] pt-3 dark:border-[#1F2B25]">
              <span className="text-sm font-medium text-[#131A16] dark:text-[#EAF0EC]">
                {t(uiLanguage, 'transliterationLabel')}
              </span>
              <button
                type="button"
                aria-pressed={showTransliteration}
                onClick={onToggleTransliteration}
                className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  showTransliteration
                    ? 'border-[#0B5D45] bg-[#0B5D45]/10 text-[#0B5D45] dark:border-[#22A87E] dark:bg-[#22A87E]/15 dark:text-[#22A87E]'
                    : 'border-[#D4DBD5] text-[#4B554E] dark:border-[#24332C] dark:text-[#98A69D]'
                }`}
              >
                {showTransliteration
                  ? t(uiLanguage, 'toggleOn')
                  : t(uiLanguage, 'toggleOff')}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#E2E6E1] pt-3 dark:border-[#1F2B25]">
              <span className="text-sm font-medium text-[#131A16] dark:text-[#EAF0EC]">
                {t(uiLanguage, 'audioCuesLabel')}
              </span>
              <button
                type="button"
                aria-pressed={audioOnlyCues}
                onClick={onToggleAudioCues}
                className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  audioOnlyCues
                    ? 'border-[#0B5D45] bg-[#0B5D45]/10 text-[#0B5D45] dark:border-[#22A87E] dark:bg-[#22A87E]/15 dark:text-[#22A87E]'
                    : 'border-[#D4DBD5] text-[#4B554E] dark:border-[#24332C] dark:text-[#98A69D]'
                }`}
              >
                {audioOnlyCues
                  ? t(uiLanguage, 'toggleOn')
                  : t(uiLanguage, 'toggleOff')}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#E2E6E1] pt-3 dark:border-[#1F2B25]">
              <span className="text-sm font-medium text-[#131A16] dark:text-[#EAF0EC]">
                {t(uiLanguage, 'arabicFontLabel')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease Arabic font size"
                  onClick={() => onChangeArabicFontSize(Math.max(22, arabicFontSize - 3))}
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-[#D4DBD5] text-xs font-bold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC]"
                >
                  A-
                </button>
                <span className="font-mono-tabular w-10 text-center text-xs font-semibold text-[#4B554E] dark:text-[#98A69D]">
                  {arabicFontSize}px
                </span>
                <button
                  type="button"
                  aria-label="Increase Arabic font size"
                  onClick={() => onChangeArabicFontSize(Math.min(46, arabicFontSize + 3))}
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-[#D4DBD5] text-xs font-bold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC]"
                >
                  A+
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 3. Trophies & Milestones */}
      <section
        aria-label={t(uiLanguage, 'trophiesSectionTitle')}
        data-testid="trophies-grid"
        className="rounded-2xl border border-[#E2E6E1] bg-white p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-lg font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              <Trophy className="h-5 w-5 text-[#A67C2E] dark:text-[#D9A74A]" aria-hidden="true" />
              <h2 className="font-display">{t(uiLanguage, 'trophiesSectionTitle')}</h2>
            </div>
            <p className="mt-1 text-xs text-[#4B554E] dark:text-[#98A69D]">
              {t(uiLanguage, 'trophiesSectionDesc')}
            </p>
          </div>

          <div className="font-mono-tabular text-sm font-bold text-[#0B5D45] dark:text-[#22A87E] whitespace-nowrap">
            {shareSummary.earnedCount} / {shareSummary.totalCount}{' '}
            {t(uiLanguage, 'trophiesEarnedLabel')}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {trophies.map((tr) => {
            const Icon = getTrophyIcon(tr.id);
            const pct = Math.round((tr.progress / tr.target) * 100);
            return (
              <div
                key={tr.id}
                data-unlocked={tr.unlocked ? 'true' : 'false'}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  tr.unlocked
                    ? 'border-[#A67C2E]/50 bg-[#A67C2E]/8 dark:border-[#D9A74A]/45 dark:bg-[#D9A74A]/10'
                    : 'border-[#E2E6E1] bg-[#F6F7F5] dark:border-[#1F2B25] dark:bg-[#0B110E]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        tr.unlocked
                          ? 'bg-[#A67C2E] text-white dark:bg-[#D9A74A] dark:text-[#07110D]'
                          : 'bg-white text-[#4B554E] border border-[#E2E6E1] dark:bg-[#131B17] dark:text-[#98A69D] dark:border-[#1F2B25]'
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        tr.unlocked
                          ? 'text-[#8A6118] dark:text-[#E8C67A]'
                          : 'text-[#6B766E] dark:text-[#7F8E85]'
                      }`}
                    >
                      {tr.unlocked
                        ? t(uiLanguage, 'trophyUnlocked')
                        : `${tr.progress}/${tr.target}`}
                    </span>
                  </div>

                  <h3 className="mt-3 text-sm font-bold text-[#131A16] dark:text-[#EAF0EC]">
                    {uiLanguage === 'ar' ? tr.titleAr : tr.titleEn}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B554E] dark:text-[#98A69D]">
                    {uiLanguage === 'ar' ? tr.descriptionAr : tr.descriptionEn}
                  </p>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    className={`h-full transition-[width] duration-300 ${
                      tr.unlocked
                        ? 'bg-[#A67C2E] dark:bg-[#D9A74A]'
                        : 'bg-[#0B5D45] dark:bg-[#22A87E]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Share Your Progress */}
      <section
        aria-label={t(uiLanguage, 'shareSectionTitle')}
        data-testid="share-progress-card"
        className="rounded-2xl border border-[#E2E6E1] bg-white p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-lg font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              <Share2 className="h-5 w-5 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
              <h2 className="font-display">{t(uiLanguage, 'shareSectionTitle')}</h2>
            </div>
            <p className="mt-1 text-xs text-[#4B554E] dark:text-[#98A69D]">
              {t(uiLanguage, 'shareSectionDesc')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="share-progress-btn"
              onClick={handleShareProgress}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0B5D45] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D]"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>{t(uiLanguage, 'shareButton')}</span>
            </button>

            <button
              type="button"
              data-testid="copy-summary-btn"
              onClick={handleCopySummary}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D4DBD5] bg-[#F6F7F5] px-4 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>{t(uiLanguage, 'copySummaryButton')}</span>
            </button>

            <button
              type="button"
              data-testid="download-card-btn"
              onClick={handleDownloadCard}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D4DBD5] bg-[#F6F7F5] px-4 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
            >
              <ImageDown className="h-4 w-4" aria-hidden="true" />
              <span>{t(uiLanguage, 'downloadCardButton')}</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-3.5 dark:border-[#1F2B25] dark:bg-[#0B110E]">
            <div className="font-mono-tabular text-2xl font-bold text-[#131A16] dark:text-[#EAF0EC]">
              {shareSummary.strongAyahsCount}
            </div>
            <div className="mt-0.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
              {t(uiLanguage, 'statStrongAyahs')}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-3.5 dark:border-[#1F2B25] dark:bg-[#0B110E]">
            <div className="font-mono-tabular text-2xl font-bold text-[#131A16] dark:text-[#EAF0EC]">
              {shareSummary.pagesCompleted}/604
            </div>
            <div className="mt-0.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
              {t(uiLanguage, 'statPagesRead')}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-3.5 dark:border-[#1F2B25] dark:bg-[#0B110E]">
            <div className="font-mono-tabular text-2xl font-bold text-[#131A16] dark:text-[#EAF0EC]">
              {shareSummary.bookmarksCount}
            </div>
            <div className="mt-0.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
              {t(uiLanguage, 'statBookmarks')}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-3.5 dark:border-[#1F2B25] dark:bg-[#0B110E]">
            <div className="font-mono-tabular text-2xl font-bold text-[#A67C2E] dark:text-[#D9A74A]">
              {shareSummary.earnedCount}/{shareSummary.totalCount}
            </div>
            <div className="mt-0.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
              {t(uiLanguage, 'statTrophies')}
            </div>
          </div>
        </div>

        <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-4 font-sans text-xs leading-relaxed text-[#2C3630] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#C8D3CC]">
          {shareSummary.text}
        </pre>

        {shareFeedback && (
          <div
            role="status"
            data-testid="share-feedback"
            className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#0B5D45] dark:text-[#22A87E]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{shareFeedback}</span>
          </div>
        )}
      </section>
    </div>
  );
};
