export type RecitationStyle = 'Murattal' | 'Mujawwad' | "Mu'allim";

export interface Sheikh {
  id: string;
  name: string;
  arabicName: string;
  style: RecitationStyle;
  country: string;
  everyAyahFolder: string;
  islamicNetworkEdition: string;
  bitrateLabel: string;
}

export type TranslationCode = 'en' | 'ar' | 'fr' | 'ur' | 'id' | 'tr' | 'es';

export interface TranslationLanguage {
  code: TranslationCode;
  label: string;
  nativeLabel: string;
  alquranEdition: string;
  direction: 'ltr' | 'rtl';
}

export interface SurahMeta {
  number: number;
  arabicName: string;
  englishName: string;
  transliteration: string;
  revelationType: 'Meccan' | 'Medinan';
  totalAyahs: number;
  startingGlobalAyah: number;
  juz: number;
  startPage: number;
}

export interface Ayah {
  numberInSurah: number;
  globalNumber: number;
  arabicText: string;
  transliteration: string;
  translations: Partial<Record<TranslationCode, string>>;
}

export interface SurahData {
  meta: SurahMeta;
  ayahs: Ayah[];
  source: 'bundled' | 'cached' | 'network';
}

export type BookmarkTag = 'Memorizing' | 'Needs Review' | 'Mastered' | 'Favorite';

export interface BookmarkItem {
  key: string; // `${surahNumber}:${ayahNumber}`
  surahNumber: number;
  surahName: string;
  arabicSurahName: string;
  ayahNumber: number;
  arabicText: string;
  translationPreview: string;
  tag: BookmarkTag;
  note: string;
  createdAt: number;
}

export type PauseMode = 'proportional' | 'fixed';

export interface LearnerConfig {
  enabled: boolean;
  pauseMode: PauseMode;
  multiplier: 1 | 1.25 | 1.5 | 2;
  fixedSeconds: number;
  repeatPerAyah: 1 | 2 | 3 | 5 | 7;
  chainAccumulation: boolean;
  rangeStart: number;
  rangeEnd: number;
  chimeEnabled: boolean;
  playbackRate: 0.75 | 1 | 1.25;
  recordCompareEnabled: boolean;
  voiceCheckEnabled: boolean;
}

export type PlaybackPhase = 'idle' | 'loading' | 'sheikh_reciting' | 'user_turn' | 'paused';

export interface RecitationCheckResult {
  ayahKey: string;
  matchRatio: number; // 0 to 1
  confidencePercent: number; // 0 to 100
  verdict: 'continue' | 'repeat';
  matchedWords: string[];
  missedWords: string[];
  transcript: string;
  checkedAt: number;
}

export interface LearnerRuntimeState {
  phase: PlaybackPhase;
  queue: number[];
  queueIndex: number;
  currentAyah: number;
  currentRepeat: number;
  pauseTotalSeconds: number;
  pauseRemainingSeconds: number;
  usingSimulatedAudio: boolean;
  isRecordingUser: boolean;
  isListeningVoice: boolean;
  activeWordIndex: number; // -1 when not highlighting
  lastCheckResult: RecitationCheckResult | null;
}

export interface OfflinePackage {
  id: string; // `${sheikhId}:${surahNumber}`
  sheikhId: string;
  sheikhName: string;
  surahNumber: number;
  surahName: string;
  arabicSurahName: string;
  ayahCount: number;
  byteSize: number;
  downloadedAt: number;
}

export type LearningPath = 'hifz' | 'beginner' | 'meaning';

export type AyahStrength = 'new' | 'learning' | 'review' | 'strong';

export interface AyahProgressRecord {
  key: string; // `${surahNumber}:${ayahNumber}`
  surahNumber: number;
  ayahNumber: number;
  strength: AyahStrength;
  intervalDays: number;
  easeFactor: number;
  slipUps: number;
  missedWords: string[];
  lastReviewedAt: number;
  nextReviewAt: number;
}

export interface LastReadPosition {
  surahNumber: number;
  ayahNumber: number;
  page: number;
  updatedAt: number;
}

export interface KhatmPlanState {
  targetDays: number;
  pagesCompleted: number;
  daysElapsed: number;
  missedDays: number;
  groupName: string;
  groupPagesTotal: number;
}

export interface MutashabihahPair {
  id: string;
  surahA: number;
  ayahA: number;
  textA: string;
  surahB: number;
  ayahB: number;
  textB: string;
  similarity: number;
  diffNote: string;
}

export type AppView =
  | 'study'
  | 'hifz'
  | 'bookmarks'
  | 'offline'
  | 'settings'
  | 'carmode';

export type UiLanguage = 'en' | 'ar';

export interface UserSettings {
  uiLanguage: UiLanguage;
  darkMode: boolean;
  translationCode: TranslationCode;
  showTransliteration: boolean;
  audioOnlyCues: boolean;
  arabicFontSize: number;
}

export type TrophyId =
  | 'first_step'
  | 'steadfast_ten'
  | 'khatm_seeker'
  | 'juz_milestone'
  | 'quarter_khatm'
  | 'verse_curator'
  | 'offline_traveler';

export interface TrophyStatus {
  id: TrophyId;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  category: 'hifz' | 'khatm' | 'study';
  progress: number;
  target: number;
  unlocked: boolean;
}

export interface TrophyEvaluationInput {
  ayahProgress: Record<string, AyahProgressRecord>;
  pagesCompleted: number;
  bookmarksCount: number;
  offlineCount: number;
}

export interface ShareProgressSummary {
  text: string;
  earnedCount: number;
  totalCount: number;
  strongAyahsCount: number;
  reviewedAyahsCount: number;
  pagesCompleted: number;
  khatmPercent: number;
  bookmarksCount: number;
}

