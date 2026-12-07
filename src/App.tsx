import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Ear,
  Languages,
  Moon,
  Sun,
  Type,
} from 'lucide-react';
import { SURAHS_META, TRANSLATION_LANGUAGES } from './data/surahsMeta';
import { SHEIKHS } from './data/sheikhs';
import {
  AppView,
  Ayah,
  BookmarkTag,
  LearningPath,
  OfflinePackage,
  RecitationCheckResult,
  Sheikh,
  SurahData,
  SurahMeta,
  TranslationCode,
  UiLanguage,
  UserSettings,
} from './types/quran';
import { loadSurahData } from './utils/quranService';
import {
  deleteOfflinePackage,
  downloadSurahPackage,
  listOfflinePackages,
} from './utils/offlineStorage';
import { t } from './utils/i18n';
import { evaluateTrophies } from './utils/trophies';
import { useFirebase } from './contexts/FirebaseContext';
import { useBookmarks } from './hooks/useBookmarks';
import { useHifzState } from './hooks/useHifzState';
import { useLearnerController } from './hooks/useLearnerController';
import { Header } from './components/Header';
import { MobileNav } from './components/MobileNav';
import { SurahSheikhSidebar } from './components/SurahSheikhSidebar';
import { LearnerControlDeck } from './components/LearnerControlDeck';
import { AyahList } from './components/AyahList';
import { HifzHubView } from './components/HifzHubView';
import { BookmarksView } from './components/BookmarksView';
import { OfflineView } from './components/OfflineView';
import { SettingsView } from './components/SettingsView';
import { CarModeView } from './components/CarModeView';
import { MobileCarGuideModal } from './components/MobileCarGuideModal';
import { PWAInstallButton } from './components/PWAInstallButton';

const SETTINGS_STORAGE_KEY = 'hafidhni_settings_v1';

interface StoredAppSettings {
  uiLanguage: UiLanguage;
  translationCode: TranslationCode;
  showTransliteration: boolean;
  audioOnlyCues: boolean;
  arabicFontSize: number;
}

function readInitialSettings(): StoredAppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredAppSettings>;
      return {
        uiLanguage: parsed.uiLanguage === 'ar' ? 'ar' : 'en',
        translationCode: parsed.translationCode ?? 'en',
        showTransliteration:
          typeof parsed.showTransliteration === 'boolean'
            ? parsed.showTransliteration
            : true,
        audioOnlyCues:
          typeof parsed.audioOnlyCues === 'boolean' ? parsed.audioOnlyCues : false,
        arabicFontSize:
          typeof parsed.arabicFontSize === 'number'
            ? Math.max(22, Math.min(46, parsed.arabicFontSize))
            : 30,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    uiLanguage: 'en',
    translationCode: 'en',
    showTransliteration: true,
    audioOnlyCues: false,
    arabicFontSize: 30,
  };
}

export default function App() {
  const initialSettings = useMemo(() => readInitialSettings(), []);

  const [activeView, setActiveView] = useState<AppView>('study');
  const [selectedSurahNumber, setSelectedSurahNumber] = useState<number>(1);
  const [selectedSheikhId, setSelectedSheikhId] = useState<string>(SHEIKHS[0].id);
  const [uiLanguage, setUiLanguage] = useState<UiLanguage>(initialSettings.uiLanguage);
  const [translationCode, setTranslationCode] = useState<TranslationCode>(
    initialSettings.translationCode
  );
  const [showTransliteration, setShowTransliteration] = useState<boolean>(
    initialSettings.showTransliteration
  );
  const [audioOnlyCues, setAudioOnlyCues] = useState<boolean>(
    initialSettings.audioOnlyCues
  );
  const [arabicFontSize, setArabicFontSize] = useState<number>(
    initialSettings.arabicFontSize
  );
  const [readingMode, setReadingMode] = useState<'cards' | 'mushaf'>('cards');
  const [mobileGuideOpen, setMobileGuideOpen] = useState<boolean>(false);
  const [bannerImgFailed, setBannerImgFailed] = useState<boolean>(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('hafidhni_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // ignore
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('hafidhni_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.dir = uiLanguage === 'ar' ? 'rtl' : 'ltr';
    root.lang = uiLanguage;
  }, [uiLanguage]);

  useEffect(() => {
    try {
      const toStore: StoredAppSettings = {
        uiLanguage,
        translationCode,
        showTransliteration,
        audioOnlyCues,
        arabicFontSize,
      };
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // ignore
    }
  }, [
    uiLanguage,
    translationCode,
    showTransliteration,
    audioOnlyCues,
    arabicFontSize,
  ]);

  const selectedSurahMeta = useMemo(
    () => SURAHS_META.find((s) => s.number === selectedSurahNumber) || SURAHS_META[0],
    [selectedSurahNumber]
  );

  const selectedSheikh = useMemo(
    () => SHEIKHS.find((sh) => sh.id === selectedSheikhId) || SHEIKHS[0],
    [selectedSheikhId]
  );

  const [surahData, setSurahData] = useState<SurahData | null>(null);
  const [loadingSurah, setLoadingSurah] = useState<boolean>(true);
  const [surahError, setSurahError] = useState<string | null>(null);

  const fetchSurah = useCallback(
    async (surahNum: number, lang: TranslationCode) => {
      setLoadingSurah(true);
      setSurahError(null);
      try {
        const data = await loadSurahData(surahNum, lang);
        setSurahData(data);
      } catch {
        setSurahError(
          'Unable to load this Surah while offline. Choose a pre-bundled or previously saved Surah.'
        );
      } finally {
        setLoadingSurah(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchSurah(selectedSurahNumber, translationCode);
  }, [selectedSurahNumber, translationCode, fetchSurah]);

  const ayahs = useMemo(() => surahData?.ayahs ?? [], [surahData]);

  const hifz = useHifzState();

  const handleRecitationChecked = useCallback(
    (surahNum: number, ayahNum: number, result: RecitationCheckResult) => {
      hifz.recordAyahReview(
        surahNum,
        ayahNum,
        result.verdict === 'continue' ? 'strong' : 'slip',
        result.missedWords
      );
    },
    [hifz]
  );

  const learner = useLearnerController({
    surahMeta: selectedSurahMeta,
    ayahs,
    sheikh: selectedSheikh,
    audioOnlyCues,
    carModeActive: activeView === 'carmode',
    onRecitationChecked: handleRecitationChecked,
  });

  useEffect(() => {
    if (learner.runtime.phase === 'sheikh_reciting') {
      hifz.setLastRead(
        selectedSurahMeta.number,
        learner.runtime.currentAyah,
        selectedSurahMeta.startPage
      );
    }
  }, [
    learner.runtime.phase,
    learner.runtime.currentAyah,
    selectedSurahMeta.number,
    selectedSurahMeta.startPage,
    hifz.setLastRead,
  ]);

  const {
    bookmarks,
    toggleBookmark,
    updateBookmark,
    removeBookmark,
    hydrateBookmarks,
  } = useBookmarks();

  const [offlinePackages, setOfflinePackages] = useState<OfflinePackage[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);

  const { user, authReady, loadCloudState, saveCloudState } = useFirebase();
  const hydratedUidRef = useRef<string | null>(null);

  const trophiesEarnedCount = useMemo(
    () =>
      evaluateTrophies({
        ayahProgress: hifz.ayahProgress,
        pagesCompleted: hifz.khatmPlan.pagesCompleted,
        bookmarksCount: bookmarks.length,
        offlineCount: offlinePackages.length,
      }).filter((tr) => tr.unlocked).length,
    [
      hifz.ayahProgress,
      hifz.khatmPlan.pagesCompleted,
      bookmarks.length,
      offlinePackages.length,
    ]
  );

  const buildCloudPayload = useCallback(() => {
    const currentSettings: UserSettings = {
      uiLanguage,
      darkMode,
      translationCode,
      showTransliteration,
      audioOnlyCues,
      arabicFontSize,
    };
    return {
      settings: currentSettings,
      learningPath: hifz.learningPath,
      khatmPlan: hifz.khatmPlan,
      lastRead: hifz.lastRead,
      ayahProgress: hifz.ayahProgress,
      bookmarks,
      trophiesEarnedCount,
    };
  }, [
    uiLanguage,
    darkMode,
    translationCode,
    showTransliteration,
    audioOnlyCues,
    arabicFontSize,
    hifz.learningPath,
    hifz.khatmPlan,
    hifz.lastRead,
    hifz.ayahProgress,
    bookmarks,
    trophiesEarnedCount,
  ]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      hydratedUidRef.current = null;
      return;
    }
    if (hydratedUidRef.current === user.uid) return;
    hydratedUidRef.current = user.uid;

    void loadCloudState(user.uid).then((cloud) => {
      if (!cloud) return;
      if (cloud.settings) {
        if (cloud.settings.uiLanguage) setUiLanguage(cloud.settings.uiLanguage);
        if (typeof cloud.settings.darkMode === 'boolean') setDarkMode(cloud.settings.darkMode);
        if (cloud.settings.translationCode) setTranslationCode(cloud.settings.translationCode);
        if (typeof cloud.settings.showTransliteration === 'boolean') {
          setShowTransliteration(cloud.settings.showTransliteration);
        }
        if (typeof cloud.settings.audioOnlyCues === 'boolean') {
          setAudioOnlyCues(cloud.settings.audioOnlyCues);
        }
        if (typeof cloud.settings.arabicFontSize === 'number') {
          setArabicFontSize(cloud.settings.arabicFontSize);
        }
      }
      if (cloud.bookmarks) {
        hydrateBookmarks(cloud.bookmarks);
      }
      hifz.hydrateHifzData({
        lastRead: cloud.lastRead ?? null,
        ayahProgress: cloud.ayahProgress,
        khatmPlan: cloud.khatmPlan,
        learningPath: cloud.learningPath,
      });
    });
  }, [authReady, user, loadCloudState, hydrateBookmarks, hifz.hydrateHifzData]);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const timer = window.setTimeout(() => {
      void saveCloudState(buildCloudPayload());
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [authReady, user, buildCloudPayload, saveCloudState]);

  const handleManualSync = useCallback(async () => {
    await saveCloudState(buildCloudPayload());
  }, [saveCloudState, buildCloudPayload]);

  const refreshOfflinePackages = useCallback(async () => {
    const pkgs = await listOfflinePackages();
    setOfflinePackages(pkgs);
  }, []);

  useEffect(() => {
    refreshOfflinePackages();
  }, [refreshOfflinePackages]);

  const handleDownloadSurah = useCallback(
    async (meta: SurahMeta, sheikh: Sheikh) => {
      const pkgId = `${sheikh.id}:${meta.number}`;
      setDownloadingId(pkgId);
      setDownloadProgress({ completed: 0, total: meta.totalAyahs });
      try {
        const data = await loadSurahData(meta.number, translationCode);
        await downloadSurahPackage(meta, data.ayahs, sheikh, (completed, total) => {
          setDownloadProgress({ completed, total });
        });
        await refreshOfflinePackages();
      } finally {
        setDownloadingId(null);
        setDownloadProgress(null);
      }
    },
    [translationCode, refreshOfflinePackages]
  );

  const handleDeletePackage = useCallback(
    async (pkgId: string) => {
      await deleteOfflinePackage(pkgId);
      await refreshOfflinePackages();
    },
    [refreshOfflinePackages]
  );

  const handleSelectSurah = useCallback(
    (surahNum: number) => {
      const meta = SURAHS_META.find((s) => s.number === surahNum);
      setSelectedSurahNumber(surahNum);
      if (meta) {
        hifz.setLastRead(surahNum, 1, meta.startPage);
      }
    },
    [hifz.setLastRead]
  );

  const handleJumpToAyah = useCallback(
    (surahNum: number, ayahNum: number) => {
      const meta = SURAHS_META.find((s) => s.number === surahNum);
      setSelectedSurahNumber(surahNum);
      setActiveView('study');
      if (meta) {
        hifz.setLastRead(surahNum, ayahNum, meta.startPage);
      }
      setTimeout(() => {
        learner.playFromAyah(ayahNum);
      }, 200);
    },
    [learner, hifz.setLastRead]
  );

  const handleApplyLearningPath = useCallback(
    (path: LearningPath) => {
      hifz.setLearningPath(path);
      if (path === 'beginner') {
        setShowTransliteration(true);
        learner.updateConfig({
          enabled: true,
          playbackRate: 0.75,
          pauseMode: 'proportional',
          multiplier: 2,
          repeatPerAyah: 3,
        });
      } else if (path === 'hifz') {
        learner.updateConfig({
          enabled: true,
          playbackRate: 1,
          pauseMode: 'proportional',
          multiplier: 1.5,
          repeatPerAyah: 2,
        });
      } else {
        setShowTransliteration(true);
        learner.updateConfig({
          enabled: true,
          playbackRate: 1,
          repeatPerAyah: 1,
        });
      }
    },
    [hifz.setLearningPath, learner.updateConfig]
  );

  const currentPkgId = `${selectedSheikh.id}:${selectedSurahMeta.number}`;
  const isCurrentSurahCachedForSheikh = offlinePackages.some(
    (p) => p.id === currentPkgId
  );

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#131A16] dark:bg-[#0B110E] dark:text-[#EAF0EC]">
      <Header
        activeView={activeView}
        uiLanguage={uiLanguage}
        onSelectView={setActiveView}
        bookmarkCount={bookmarks.length}
        offlineCount={offlinePackages.length}
        dueRevisionCount={hifz.dueQueue.length}
      />

      <main className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6 md:pb-12 lg:px-8">
        {activeView === 'study' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[310px_minmax(0,1fr)] lg:items-start">
            {/* Left Rail: 114 Surahs & 14 Sheikhs */}
            <div className="lg:sticky lg:top-20">
              <SurahSheikhSidebar
                uiLanguage={uiLanguage}
                selectedSurah={selectedSurahMeta}
                selectedSheikh={selectedSheikh}
                currentAyahs={ayahs}
                lastRead={hifz.lastRead}
                onSelectSurah={handleSelectSurah}
                onJumpToAyah={handleJumpToAyah}
                onSelectSheikh={(id) => setSelectedSheikhId(id)}
                offlinePackages={offlinePackages}
              />
            </div>

            {/* Main Study & Learner Stage */}
            <div className="min-w-0 space-y-5">
              {/* Atmospheric Surah Banner */}
              <section
                aria-label="Surah Overview"
                className="relative overflow-hidden rounded-2xl border border-[#E2E6E1] bg-[#0B3B2C] text-white dark:border-[#1F2B25]"
              >
                {!bannerImgFailed && (
                  <img
                    src="/src/assets/images/quran_study_banner_1796636655312.jpg"
                    alt="Sunlit Islamic study sanctuary"
                    referrerPolicy="no-referrer"
                    onError={() => setBannerImgFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/30" />
                <div className="relative flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-end sm:p-7">
                  <div>
                    <div className="text-xs font-medium text-white/80">
                      Surah {selectedSurahMeta.number} · Juz {selectedSurahMeta.juz} · Pg{' '}
                      {selectedSurahMeta.startPage} · {selectedSurahMeta.totalAyahs} Ayahs ·{' '}
                      {selectedSurahMeta.revelationType}
                      {surahData?.source === 'bundled' || isCurrentSurahCachedForSheikh
                        ? ' · Offline Ready'
                        : ''}
                    </div>
                    <h1 className="font-display mt-1.5 text-2xl font-bold text-white sm:text-3xl">
                      {selectedSurahMeta.transliteration} — {selectedSurahMeta.englishName}
                    </h1>
                    <p className="mt-1 text-sm text-white/85">
                      Recited by {selectedSheikh.name} ({selectedSheikh.style}) · Hafs &apos;an &apos;Asim Uthmani
                    </p>
                  </div>

                  <div
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-4xl font-bold text-[#F4E3B8] sm:text-5xl"
                  >
                    {selectedSurahMeta.arabicName}
                  </div>
                </div>
              </section>

              {/* Workspace Study Toolbar */}
              <section
                aria-label="Study Controls"
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2E6E1] bg-white p-3 sm:px-4 dark:border-[#1F2B25] dark:bg-[#131B17]"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {/* Multilingual Translation Selector */}
                  <div className="flex items-center gap-1.5">
                    <Languages
                      className="h-4 w-4 text-[#4B554E] dark:text-[#98A69D]"
                      aria-hidden="true"
                    />
                    <label htmlFor="translation-language" className="sr-only">
                      Translation Language
                    </label>
                    <select
                      id="translation-language"
                      value={translationCode}
                      onChange={(e) =>
                        setTranslationCode(e.target.value as TranslationCode)
                      }
                      className="min-h-[38px] max-w-[126px] rounded-xl border border-[#D4DBD5] bg-[#F6F7F5] px-2 text-xs font-semibold text-[#131A16] focus:border-[#0B5D45] focus:outline-none dark:border-[#24332C] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
                    >
                      {TRANSLATION_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.nativeLabel}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Transliteration Toggle */}
                  <button
                    type="button"
                    aria-pressed={showTransliteration}
                    onClick={() => setShowTransliteration((v) => !v)}
                    className={`min-h-[38px] rounded-xl border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      showTransliteration
                        ? 'border-[#0B5D45] bg-[#0B5D45]/10 text-[#0B5D45] dark:border-[#22A87E] dark:bg-[#22A87E]/15 dark:text-[#22A87E]'
                        : 'border-[#D4DBD5] text-[#4B554E] dark:border-[#24332C] dark:text-[#98A69D]'
                    }`}
                  >
                    {t(uiLanguage, 'translit')}
                  </button>

                  {/* Audio-Only Eyes-Free Accessibility Cues */}
                  <button
                    type="button"
                    aria-pressed={audioOnlyCues}
                    onClick={() => setAudioOnlyCues((v) => !v)}
                    title="Speak verse & turn cues aloud for blind or eyes-free learners"
                    className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      audioOnlyCues
                        ? 'border-[#0B5D45] bg-[#0B5D45]/10 text-[#0B5D45] dark:border-[#22A87E] dark:bg-[#22A87E]/15 dark:text-[#22A87E]'
                        : 'border-[#D4DBD5] text-[#4B554E] dark:border-[#24332C] dark:text-[#98A69D]'
                    }`}
                  >
                    <Ear className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t(uiLanguage, 'audioCues')}</span>
                  </button>

                  {/* Reading View Mode */}
                  <div
                    role="group"
                    aria-label="Reading Layout"
                    className="inline-flex rounded-xl bg-[#F6F7F5] p-1 dark:bg-[#0B110E]"
                  >
                    <button
                      type="button"
                      onClick={() => setReadingMode('cards')}
                      className={`min-h-[32px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        readingMode === 'cards'
                          ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#1B2620] dark:text-[#EAF0EC]'
                          : 'text-[#4B554E] dark:text-[#98A69D]'
                      }`}
                    >
                      {t(uiLanguage, 'layoutStudy')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReadingMode('mushaf')}
                      className={`min-h-[32px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        readingMode === 'mushaf'
                          ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#1B2620] dark:text-[#EAF0EC]'
                          : 'text-[#4B554E] dark:text-[#98A69D]'
                      }`}
                    >
                      {t(uiLanguage, 'layoutMushaf')}
                    </button>
                  </div>

                  {/* Arabic Font Scale */}
                  <div className="inline-flex items-center gap-0.5 rounded-xl border border-[#D4DBD5] px-1.5 py-0.5 dark:border-[#24332C]">
                    <Type
                      className="h-3.5 w-3.5 text-[#4B554E] dark:text-[#98A69D]"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      aria-label="Decrease Arabic font size"
                      onClick={() => setArabicFontSize((s) => Math.max(22, s - 3))}
                      className="min-h-[32px] min-w-[26px] text-xs font-bold text-[#131A16] hover:text-[#0B5D45] dark:text-[#EAF0EC]"
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      aria-label="Increase Arabic font size"
                      onClick={() => setArabicFontSize((s) => Math.min(46, s + 3))}
                      className="min-h-[32px] min-w-[26px] text-xs font-bold text-[#131A16] hover:text-[#0B5D45] dark:text-[#EAF0EC]"
                    >
                      A+
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {/* Save Surah Offline Button */}
                  {isCurrentSurahCachedForSheikh ? (
                    <span className="inline-flex min-h-[38px] items-center gap-1.5 px-2 text-xs font-semibold text-[#0B5D45] dark:text-[#22A87E] whitespace-nowrap">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t(uiLanguage, 'audioSavedOffline')}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(downloadingId)}
                      onClick={() =>
                        handleDownloadSurah(selectedSurahMeta, selectedSheikh)
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D4DBD5] bg-[#F6F7F5] px-2.5 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] disabled:opacity-50 dark:border-[#24332C] dark:bg-[#0B110E] dark:text-[#EAF0EC] whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {downloadingId === currentPkgId && downloadProgress
                          ? `${downloadProgress.completed}/${downloadProgress.total}`
                          : t(uiLanguage, 'saveOffline')}
                      </span>
                    </button>
                  )}

                  {/* PWA Install Prompt */}
                  <PWAInstallButton
                    compact
                    onOpenGuide={() => setMobileGuideOpen(true)}
                  />

                  {/* Theme Switch */}
                  <button
                    type="button"
                    onClick={() => setDarkMode((d) => !d)}
                    aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#D4DBD5] text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620]"
                  >
                    {darkMode ? (
                      <Sun className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Moon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </section>

              {/* Quran Learner Studio Deck */}
              <LearnerControlDeck
                uiLanguage={uiLanguage}
                surahMeta={selectedSurahMeta}
                sheikh={selectedSheikh}
                config={learner.config}
                runtime={learner.runtime}
                recordingsByAyah={learner.recordingsByAyah}
                recordingError={learner.recordingError}
                voiceNotice={learner.voiceNotice}
                liveTranscript={learner.liveTranscript}
                compareStatus={learner.compareStatus}
                onUpdateConfig={learner.updateConfig}
                onTogglePlayPause={learner.togglePlayPause}
                onStop={learner.stop}
                onPrev={learner.skipToPrev}
                onNext={learner.skipToNext}
                onReplay={learner.replayCurrentAyah}
                onSubmitVoiceTranscript={learner.submitVoiceTranscriptCheck}
                onPlayUserRecording={learner.playUserRecording}
                onRunSideBySideCompare={learner.runSideBySideCompare}
                onClearRecording={learner.clearRecording}
              />

              {/* Verses / Ayah Stage */}
              {loadingSurah ? (
                <div className="space-y-3" aria-busy="true">
                  {[1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-36 animate-pulse rounded-2xl border border-[#E2E6E1] bg-white p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
                    />
                  ))}
                </div>
              ) : surahError ? (
                <div className="rounded-2xl border border-[#E2E6E1] bg-white p-8 text-center dark:border-[#1F2B25] dark:bg-[#131B17]">
                  <p className="text-sm font-medium text-[#131A16] dark:text-[#EAF0EC]">
                    {surahError}
                  </p>
                  <div className="mt-4 flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        fetchSurah(selectedSurahNumber, translationCode)
                      }
                      className="min-h-[44px] rounded-xl bg-[#0B5D45] px-4 text-sm font-semibold text-white dark:bg-[#22A87E] dark:text-[#07110D]"
                    >
                      Retry
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedSurahNumber(1)}
                      className="min-h-[44px] rounded-xl border border-[#D4DBD5] px-4 text-sm font-semibold text-[#131A16] dark:border-[#24332C] dark:text-[#EAF0EC]"
                    >
                      Open Al-Fatihah
                    </button>
                  </div>
                </div>
              ) : (
                <AyahList
                  surahMeta={selectedSurahMeta}
                  ayahs={ayahs}
                  translationCode={translationCode}
                  showTransliteration={showTransliteration}
                  arabicFontSize={arabicFontSize}
                  viewMode={readingMode}
                  currentAyah={learner.runtime.currentAyah}
                  phase={learner.runtime.phase}
                  activeWordIndex={learner.runtime.activeWordIndex}
                  lastCheckResult={learner.runtime.lastCheckResult}
                  ayahProgress={hifz.ayahProgress}
                  bookmarks={bookmarks}
                  onPlayAyah={(num) => learner.playFromAyah(num)}
                  onTogglePlayPause={learner.togglePlayPause}
                  onRateAyah={(ayahNum, outcome) =>
                    hifz.recordAyahReview(selectedSurahMeta.number, ayahNum, outcome, [])
                  }
                  onToggleBookmark={(ayah: Ayah, tag?: BookmarkTag, note?: string) =>
                    toggleBookmark(
                      selectedSurahMeta,
                      ayah,
                      translationCode,
                      tag,
                      note
                    )
                  }
                  onUpdateBookmark={updateBookmark}
                />
              )}
            </div>
          </div>
        )}

        {activeView === 'hifz' && (
          <HifzHubView
            uiLanguage={uiLanguage}
            learningPath={hifz.learningPath}
            dueQueue={hifz.dueQueue}
            khatmPlan={hifz.khatmPlan}
            onSelectLearningPath={handleApplyLearningPath}
            onJumpToAyah={handleJumpToAyah}
            onMarkAyahStrong={(surahNum, ayahNum) =>
              hifz.recordAyahReview(surahNum, ayahNum, 'strong', [])
            }
            onLogKhatmPages={hifz.logKhatmPages}
            onRecalibrateMissedDay={hifz.recalibrateMissedDay}
            onUpdateKhatmPlan={hifz.updateKhatmPlan}
            onOpenMobileGuide={() => setMobileGuideOpen(true)}
          />
        )}

        {activeView === 'bookmarks' && (
          <BookmarksView
            uiLanguage={uiLanguage}
            bookmarks={bookmarks}
            onJumpToAyah={handleJumpToAyah}
            onUpdateBookmark={updateBookmark}
            onRemoveBookmark={removeBookmark}
            onGoToStudy={() => setActiveView('study')}
          />
        )}

        {activeView === 'offline' && (
          <OfflineView
            uiLanguage={uiLanguage}
            selectedSurah={selectedSurahMeta}
            selectedSheikh={selectedSheikh}
            translationCode={translationCode}
            offlinePackages={offlinePackages}
            downloadingId={downloadingId}
            downloadProgress={downloadProgress}
            onDownloadSurah={handleDownloadSurah}
            onDeletePackage={handleDeletePackage}
            onSelectSheikh={(id) => setSelectedSheikhId(id)}
            onOpenSurah={(num) => {
              handleSelectSurah(num);
              setActiveView('study');
            }}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            uiLanguage={uiLanguage}
            darkMode={darkMode}
            translationCode={translationCode}
            showTransliteration={showTransliteration}
            audioOnlyCues={audioOnlyCues}
            arabicFontSize={arabicFontSize}
            ayahProgress={hifz.ayahProgress}
            khatmPlan={hifz.khatmPlan}
            bookmarksCount={bookmarks.length}
            offlineCount={offlinePackages.length}
            onChangeUiLanguage={setUiLanguage}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            onChangeTranslation={setTranslationCode}
            onToggleTransliteration={() => setShowTransliteration((v) => !v)}
            onToggleAudioCues={() => setAudioOnlyCues((v) => !v)}
            onChangeArabicFontSize={setArabicFontSize}
            onManualSync={handleManualSync}
            onOpenOffline={() => setActiveView('offline')}
          />
        )}
      </main>

      {activeView === 'carmode' && (
        <CarModeView
          surahMeta={selectedSurahMeta}
          ayahs={ayahs}
          sheikh={selectedSheikh}
          translationCode={translationCode}
          config={learner.config}
          runtime={learner.runtime}
          onUpdateConfig={learner.updateConfig}
          onTogglePlayPause={learner.togglePlayPause}
          onPrev={learner.skipToPrev}
          onNext={learner.skipToNext}
          onReplay={learner.replayCurrentAyah}
          onExit={() => setActiveView('study')}
        />
      )}

      <MobileCarGuideModal
        open={mobileGuideOpen}
        onClose={() => setMobileGuideOpen(false)}
        onLaunchCarMode={() => setActiveView('carmode')}
      />

      {activeView !== 'carmode' && (
        <MobileNav
          activeView={activeView}
          uiLanguage={uiLanguage}
          onSelectView={setActiveView}
          bookmarkCount={bookmarks.length}
          dueRevisionCount={hifz.dueQueue.length}
        />
      )}
    </div>
  );
}
