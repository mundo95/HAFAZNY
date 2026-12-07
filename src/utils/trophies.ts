import {
  ShareProgressSummary,
  TrophyEvaluationInput,
  TrophyStatus,
  UiLanguage,
} from '../types/quran';
import { TOTAL_MADANI_PAGES } from './hifzPlanner';

interface TrophyBlueprint {
  id: TrophyStatus['id'];
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  category: TrophyStatus['category'];
  target: number;
  measure: (input: TrophyEvaluationInput, strongAyahs: number, reviewedAyahs: number) => number;
}

const TROPHY_BLUEPRINTS: TrophyBlueprint[] = [
  {
    id: 'first_step',
    titleEn: 'First Verse Anchored',
    titleAr: 'الخطوة الأولى',
    descriptionEn: 'Practice or review your very first Ayah with confidence.',
    descriptionAr: 'مراجعة أو تسميع أول آية قرآنية لك.',
    category: 'hifz',
    target: 1,
    measure: (_input, _strongAyahs, reviewedAyahs) => reviewedAyahs,
  },
  {
    id: 'steadfast_ten',
    titleEn: 'Ten Verses Steady',
    titleAr: 'ثبات عشر آيات',
    descriptionEn: 'Reach Strong mastery on 10 Ayahs through Learner & review.',
    descriptionAr: 'إتقان ١٠ آيات عبر الترديد والمراجعة.',
    category: 'hifz',
    target: 10,
    measure: (_input, strongAyahs) => strongAyahs,
  },
  {
    id: 'khatm_seeker',
    titleEn: 'Khatm Seeker',
    titleAr: 'طالب الختمة',
    descriptionEn: 'Log 10 Madani pages in your Adaptive Khatm Planner.',
    descriptionAr: 'إتمام ١٠ صفحات من المصحف في خطة الختمة.',
    category: 'khatm',
    target: 10,
    measure: (input) => input.pagesCompleted,
  },
  {
    id: 'juz_milestone',
    titleEn: 'One Juz Completed',
    titleAr: 'إتمام جزء كامل',
    descriptionEn: 'Complete 20 Madani pages (one full Juz) toward your Khatm.',
    descriptionAr: 'قراءة ٢٠ صفحة (جزء كامل) نحو الختمة.',
    category: 'khatm',
    target: 20,
    measure: (input) => input.pagesCompleted,
  },
  {
    id: 'quarter_khatm',
    titleEn: 'Quarter Quran Milestone',
    titleAr: 'ربع المصحف الشريف',
    descriptionEn: 'Reach 151 Madani pages in your ongoing Khatm journey.',
    descriptionAr: 'الوصول إلى ١٥١ صفحة في رحلة الختمة.',
    category: 'khatm',
    target: 151,
    measure: (input) => input.pagesCompleted,
  },
  {
    id: 'verse_curator',
    titleEn: 'Verse Curator',
    titleAr: 'جامع الآيات المحفوظة',
    descriptionEn: 'Bookmark 3 or more Ayahs with memorization notes or tags.',
    descriptionAr: 'حفظ ٣ آيات أو أكثر للمراجعة والتركيز.',
    category: 'study',
    target: 3,
    measure: (input) => input.bookmarksCount,
  },
  {
    id: 'offline_traveler',
    titleEn: 'Prepared Traveler',
    titleAr: 'رفيق السفر دون نت',
    descriptionEn: 'Save at least 1 Surah audio pack offline for travel or CarPlay.',
    descriptionAr: 'تحميل سورة واحدة على الأقل للاستماع دون إنترنت.',
    category: 'study',
    target: 1,
    measure: (input) => input.offlineCount,
  },
];

export function evaluateTrophies(input: TrophyEvaluationInput): TrophyStatus[] {
  const records = Object.values(input.ayahProgress);
  const reviewedAyahs = records.length;
  const strongAyahs = records.filter((r) => r.strength === 'strong').length;

  return TROPHY_BLUEPRINTS.map((bp) => {
    const rawProgress = Math.max(0, bp.measure(input, strongAyahs, reviewedAyahs));
    const progress = Math.min(bp.target, rawProgress);
    return {
      id: bp.id,
      titleEn: bp.titleEn,
      titleAr: bp.titleAr,
      descriptionEn: bp.descriptionEn,
      descriptionAr: bp.descriptionAr,
      category: bp.category,
      progress,
      target: bp.target,
      unlocked: rawProgress >= bp.target,
    };
  });
}

export function buildShareProgressSummary(
  input: TrophyEvaluationInput,
  lang: UiLanguage,
  learnerName?: string | null
): ShareProgressSummary {
  const trophies = evaluateTrophies(input);
  const earned = trophies.filter((tr) => tr.unlocked);
  const records = Object.values(input.ayahProgress);
  const strongAyahsCount = records.filter((r) => r.strength === 'strong').length;
  const reviewedAyahsCount = records.length;
  const pagesCompleted = Math.max(0, Math.min(TOTAL_MADANI_PAGES, input.pagesCompleted));
  const khatmPercent = Math.round((pagesCompleted / TOTAL_MADANI_PAGES) * 100);

  const namePart = learnerName?.trim() ? learnerName.trim() : null;

  const text =
    lang === 'ar'
      ? [
          namePart
            ? `تقدم ${namePart} في حفظني (حفظ ومراجعة القرآن الكريم)`
            : 'تقدمي في حفظني (حفظ ومراجعة القرآن الكريم)',
          `• صفحات الختمة: ${pagesCompleted} / ${TOTAL_MADANI_PAGES} صفحة (${khatmPercent}%)`,
          `• الآيات المتقنة: ${strongAyahsCount} (إجمالي المراجعات: ${reviewedAyahsCount})`,
          `• الآيات المحفوظة: ${input.bookmarksCount}`,
          `• الأوسمة المكتسبة: ${earned.length} / ${trophies.length}`,
          earned.length > 0
            ? `• أحدث الأوسمة: ${earned.map((e) => e.titleAr).join('، ')}`
            : '• البداية المباركة نحو حفظ القرآن الكريم',
        ].join('\n')
      : [
          namePart
            ? `${namePart}'s Quran Study Progress on حفظني (Hafizni)`
            : 'My Quran Study Progress on حفظني (Hafizni)',
          `• Khatm Progress: ${pagesCompleted} / ${TOTAL_MADANI_PAGES} pages (${khatmPercent}%)`,
          `• Strong Ayahs: ${strongAyahsCount} (${reviewedAyahsCount} total reviewed)`,
          `• Bookmarked Verses: ${input.bookmarksCount}`,
          `• Trophies Earned: ${earned.length} / ${trophies.length}`,
          earned.length > 0
            ? `• Milestones: ${earned.map((e) => e.titleEn).join(', ')}`
            : '• Starting my daily Quran study & memorization journey',
        ].join('\n');

  return {
    text,
    earnedCount: earned.length,
    totalCount: trophies.length,
    strongAyahsCount,
    reviewedAyahsCount,
    pagesCompleted,
    khatmPercent,
    bookmarksCount: input.bookmarksCount,
  };
}
