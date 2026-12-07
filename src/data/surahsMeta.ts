import { SurahMeta, TranslationLanguage } from '../types/quran';

export const TRANSLATION_LANGUAGES: TranslationLanguage[] = [
  { code: 'en', label: 'English (Saheeh International)', nativeLabel: 'English', alquranEdition: 'en.sahih', direction: 'ltr' },
  { code: 'ar', label: 'Arabic (Tafsir Al-Muyassar)', nativeLabel: 'التفسير الميسر', alquranEdition: 'ar.muyassar', direction: 'rtl' },
  { code: 'fr', label: 'French (Hamidullah)', nativeLabel: 'Français', alquranEdition: 'fr.hamidullah', direction: 'ltr' },
  { code: 'ur', label: 'Urdu (Jalandhry)', nativeLabel: 'اردو', alquranEdition: 'ur.jalandhry', direction: 'rtl' },
  { code: 'id', label: 'Indonesian (Kemenag)', nativeLabel: 'Bahasa Indonesia', alquranEdition: 'id.indonesian', direction: 'ltr' },
  { code: 'tr', label: 'Turkish (Diyanet)', nativeLabel: 'Türkçe', alquranEdition: 'tr.diyanet', direction: 'ltr' },
  { code: 'es', label: 'Spanish (Julio Cortés)', nativeLabel: 'Español', alquranEdition: 'es.cortes', direction: 'ltr' },
];

// [number, arabicName, englishName, transliteration, revelationType, totalAyahs, juz, startPage]
const RAW_SURAHS: Array<[number, string, string, string, 'Meccan' | 'Medinan', number, number, number]> = [
  [1, 'الفاتحة', 'The Opening', 'Al-Fatihah', 'Meccan', 7, 1, 1],
  [2, 'البقرة', 'The Cow', 'Al-Baqarah', 'Medinan', 286, 1, 2],
  [3, 'آل عمران', 'Family of Imran', 'Ali Imran', 'Medinan', 200, 3, 50],
  [4, 'النساء', 'The Women', 'An-Nisa', 'Medinan', 176, 4, 77],
  [5, 'المائدة', 'The Table Spread', 'Al-Maidah', 'Medinan', 120, 6, 106],
  [6, 'الأنعام', 'The Cattle', 'Al-Anam', 'Meccan', 165, 7, 128],
  [7, 'الأعراف', 'The Heights', 'Al-Araf', 'Meccan', 206, 8, 151],
  [8, 'الأنفال', 'The Spoils of War', 'Al-Anfal', 'Medinan', 75, 9, 177],
  [9, 'التوبة', 'The Repentance', 'At-Tawbah', 'Medinan', 129, 10, 187],
  [10, 'يونس', 'Jonah', 'Yunus', 'Meccan', 109, 11, 208],
  [11, 'هود', 'Hud', 'Hud', 'Meccan', 123, 11, 221],
  [12, 'يوسف', 'Joseph', 'Yusuf', 'Meccan', 111, 12, 235],
  [13, 'الرعد', 'The Thunder', 'Ar-Rad', 'Medinan', 43, 13, 249],
  [14, 'إبراهيم', 'Abraham', 'Ibrahim', 'Meccan', 52, 13, 255],
  [15, 'الحجر', 'The Rocky Tract', 'Al-Hijr', 'Meccan', 99, 14, 262],
  [16, 'النحل', 'The Bee', 'An-Nahl', 'Meccan', 128, 14, 267],
  [17, 'الإسراء', 'The Night Journey', 'Al-Isra', 'Meccan', 111, 15, 282],
  [18, 'الكهف', 'The Cave', 'Al-Kahf', 'Meccan', 110, 15, 293],
  [19, 'مريم', 'Mary', 'Maryam', 'Meccan', 98, 16, 305],
  [20, 'طه', 'Ta-Ha', 'Ta-Ha', 'Meccan', 135, 16, 312],
  [21, 'الأنبياء', 'The Prophets', 'Al-Anbya', 'Meccan', 112, 17, 322],
  [22, 'الحج', 'The Pilgrimage', 'Al-Hajj', 'Medinan', 78, 17, 332],
  [23, 'المؤمنون', 'The Believers', 'Al-Muminun', 'Meccan', 118, 18, 342],
  [24, 'النور', 'The Light', 'An-Nur', 'Medinan', 64, 18, 350],
  [25, 'الفرقان', 'The Criterion', 'Al-Furqan', 'Meccan', 77, 18, 359],
  [26, 'الشعراء', 'The Poets', 'Ash-Shuara', 'Meccan', 227, 19, 367],
  [27, 'النمل', 'The Ant', 'An-Naml', 'Meccan', 93, 19, 377],
  [28, 'القصص', 'The Stories', 'Al-Qasas', 'Meccan', 88, 20, 385],
  [29, 'العنكبوت', 'The Spider', 'Al-Ankabut', 'Meccan', 69, 20, 396],
  [30, 'الروم', 'The Romans', 'Ar-Rum', 'Meccan', 60, 21, 404],
  [31, 'لقمان', 'Luqman', 'Luqman', 'Meccan', 34, 21, 411],
  [32, 'السجدة', 'The Prostration', 'As-Sajdah', 'Meccan', 30, 21, 415],
  [33, 'الأحزاب', 'The Combined Forces', 'Al-Ahzab', 'Medinan', 73, 21, 418],
  [34, 'سبأ', 'Sheba', 'Saba', 'Meccan', 54, 22, 428],
  [35, 'فاطر', 'Originator', 'Fatir', 'Meccan', 45, 22, 434],
  [36, 'يس', 'Ya-Sin', 'Ya-Sin', 'Meccan', 83, 22, 440],
  [37, 'الصافات', 'Those Drawn Up in Ranks', 'As-Saffat', 'Meccan', 182, 23, 446],
  [38, 'ص', 'Sad', 'Sad', 'Meccan', 88, 23, 453],
  [39, 'الزمر', 'The Troops', 'Az-Zumar', 'Meccan', 75, 23, 458],
  [40, 'غافر', 'The Forgiver', 'Ghafir', 'Meccan', 85, 24, 467],
  [41, 'فصلت', 'Explained in Detail', 'Fussilat', 'Meccan', 54, 24, 477],
  [42, 'الشورى', 'The Consultation', 'Ash-Shuraa', 'Meccan', 53, 25, 483],
  [43, 'الزخرف', 'The Gold Adornments', 'Az-Zukhruf', 'Meccan', 89, 25, 489],
  [44, 'الدخان', 'The Smoke', 'Ad-Dukhan', 'Meccan', 59, 25, 496],
  [45, 'الجاثية', 'The Crouching', 'Al-Jathiyah', 'Meccan', 37, 25, 499],
  [46, 'الأحقاف', 'The Wind-Curved Sandhills', 'Al-Ahqaf', 'Meccan', 35, 26, 502],
  [47, 'محمد', 'Muhammad', 'Muhammad', 'Medinan', 38, 26, 507],
  [48, 'الفتح', 'The Victory', 'Al-Fath', 'Medinan', 29, 26, 511],
  [49, 'الحجرات', 'The Rooms', 'Al-Hujurat', 'Medinan', 18, 26, 515],
  [50, 'ق', 'Qaf', 'Qaf', 'Meccan', 45, 26, 518],
  [51, 'الذاريات', 'The Winnowing Winds', 'Adh-Dhariyat', 'Meccan', 60, 26, 520],
  [52, 'الطور', 'The Mount', 'At-Tur', 'Meccan', 49, 27, 523],
  [53, 'النجم', 'The Star', 'An-Najm', 'Meccan', 62, 27, 526],
  [54, 'القمر', 'The Moon', 'Al-Qamar', 'Meccan', 55, 27, 528],
  [55, 'الرحمن', 'The Beneficent', 'Ar-Rahman', 'Medinan', 78, 27, 531],
  [56, 'الواقعة', 'The Inevitable', 'Al-Waqiah', 'Meccan', 96, 27, 534],
  [57, 'الحديد', 'The Iron', 'Al-Hadid', 'Medinan', 29, 27, 537],
  [58, 'المجادلة', 'The Pleading Woman', 'Al-Mujadila', 'Medinan', 22, 28, 542],
  [59, 'الحشر', 'The Exile', 'Al-Hashr', 'Medinan', 24, 28, 545],
  [60, 'الممتحنة', 'She That Is Examined', 'Al-Mumtahanah', 'Medinan', 13, 28, 549],
  [61, 'الصف', 'The Ranks', 'As-Saf', 'Medinan', 14, 28, 551],
  [62, 'الجمعة', 'The Congregation', 'Al-Jumuah', 'Medinan', 11, 28, 553],
  [63, 'المنافقون', 'The Hypocrites', 'Al-Munafiqun', 'Medinan', 11, 28, 554],
  [64, 'التغابن', 'The Mutual Disillusion', 'At-Taghabun', 'Medinan', 18, 28, 556],
  [65, 'الطلاق', 'The Divorce', 'At-Talaq', 'Medinan', 12, 28, 558],
  [66, 'التحريم', 'The Prohibition', 'At-Tahrim', 'Medinan', 12, 28, 560],
  [67, 'الملك', 'The Sovereignty', 'Al-Mulk', 'Meccan', 30, 29, 562],
  [68, 'القلم', 'The Pen', 'Al-Qalam', 'Meccan', 52, 29, 564],
  [69, 'الحاقة', 'The Reality', 'Al-Haqqah', 'Meccan', 52, 29, 566],
  [70, 'المعارج', 'The Ascending Stairways', 'Al-Maarij', 'Meccan', 44, 29, 568],
  [71, 'نوح', 'Noah', 'Nuh', 'Meccan', 28, 29, 570],
  [72, 'الجن', 'The Jinn', 'Al-Jinn', 'Meccan', 28, 29, 572],
  [73, 'المزمل', 'The Enshrouded One', 'Al-Muzzammil', 'Meccan', 20, 29, 574],
  [74, 'المدثر', 'The Cloaked One', 'Al-Muddaththir', 'Meccan', 56, 29, 575],
  [75, 'القيامة', 'The Resurrection', 'Al-Qiyamah', 'Meccan', 40, 29, 577],
  [76, 'الإنسان', 'The Man', 'Al-Insan', 'Medinan', 31, 29, 578],
  [77, 'المرسلات', 'The Emissaries', 'Al-Mursalat', 'Meccan', 50, 29, 580],
  [78, 'النبأ', 'The Tidings', 'An-Naba', 'Meccan', 40, 30, 582],
  [79, 'النازعات', 'Those Who Drag Forth', 'An-Naziat', 'Meccan', 46, 30, 583],
  [80, 'عبس', 'He Frowned', 'Abasa', 'Meccan', 42, 30, 585],
  [81, 'التكوير', 'The Overthrowing', 'At-Takwir', 'Meccan', 29, 30, 586],
  [82, 'الإنفطار', 'The Cleaving', 'Al-Infitar', 'Meccan', 19, 30, 587],
  [83, 'المطففين', 'The Defrauding', 'Al-Mutaffifin', 'Meccan', 36, 30, 587],
  [84, 'الإنشقاق', 'The Sundering', 'Al-Inshiqaq', 'Meccan', 25, 30, 589],
  [85, 'البروج', 'The Mansions of the Stars', 'Al-Buruj', 'Meccan', 22, 30, 590],
  [86, 'الطارق', 'The Nightcomer', 'At-Tariq', 'Meccan', 17, 30, 591],
  [87, 'الأعلى', 'The Most High', 'Al-Ala', 'Meccan', 19, 30, 591],
  [88, 'الغاشية', 'The Overwhelming', 'Al-Ghashiyah', 'Meccan', 26, 30, 592],
  [89, 'الفجر', 'The Dawn', 'Al-Fajr', 'Meccan', 30, 30, 593],
  [90, 'البلد', 'The City', 'Al-Balad', 'Meccan', 20, 30, 594],
  [91, 'الشمس', 'The Sun', 'Ash-Shams', 'Meccan', 15, 30, 595],
  [92, 'الليل', 'The Night', 'Al-Layl', 'Meccan', 21, 30, 595],
  [93, 'الضحى', 'The Morning Hours', 'Ad-Duhaa', 'Meccan', 11, 30, 596],
  [94, 'الشرح', 'The Relief', 'Ash-Sharh', 'Meccan', 8, 30, 596],
  [95, 'التين', 'The Fig', 'At-Tin', 'Meccan', 8, 30, 597],
  [96, 'العلق', 'The Clot', 'Al-Alaq', 'Meccan', 19, 30, 597],
  [97, 'القدر', 'The Power', 'Al-Qadr', 'Meccan', 5, 30, 598],
  [98, 'البينة', 'The Clear Proof', 'Al-Bayyinah', 'Medinan', 8, 30, 598],
  [99, 'الزلزلة', 'The Earthquake', 'Az-Zalzalah', 'Medinan', 8, 30, 599],
  [100, 'العاديات', 'The Courser', 'Al-Adiyat', 'Meccan', 11, 30, 599],
  [101, 'القارعة', 'The Calamity', 'Al-Qariah', 'Meccan', 11, 30, 600],
  [102, 'التكاثر', 'The Rivalry in World Increase', 'At-Takathur', 'Meccan', 8, 30, 600],
  [103, 'العصر', 'The Declining Day', 'Al-Asr', 'Meccan', 3, 30, 601],
  [104, 'الهمزة', 'The Traducer', 'Al-Humazah', 'Meccan', 9, 30, 601],
  [105, 'الفيل', 'The Elephant', 'Al-Fil', 'Meccan', 5, 30, 601],
  [106, 'قريش', 'Quraysh', 'Quraysh', 'Meccan', 4, 30, 602],
  [107, 'الماعون', 'The Small Kindnesses', 'Al-Maun', 'Meccan', 7, 30, 602],
  [108, 'الكوثر', 'The Abundance', 'Al-Kawthar', 'Meccan', 3, 30, 602],
  [109, 'الكافرون', 'The Disbelievers', 'Al-Kafirun', 'Meccan', 6, 30, 603],
  [110, 'النصر', 'The Divine Support', 'An-Nasr', 'Medinan', 3, 30, 603],
  [111, 'المسد', 'The Palm Fiber', 'Al-Masad', 'Meccan', 5, 30, 603],
  [112, 'الإخلاص', 'The Sincerity', 'Al-Ikhlas', 'Meccan', 4, 30, 604],
  [113, 'الفلق', 'The Daybreak', 'Al-Falaq', 'Meccan', 5, 30, 604],
  [114, 'الناس', 'Mankind', 'An-Nas', 'Meccan', 6, 30, 604],
];

let globalCursor = 1;
export const SURAHS_META: SurahMeta[] = RAW_SURAHS.map(
  ([number, arabicName, englishName, transliteration, revelationType, totalAyahs, juz, startPage]) => {
    const entry: SurahMeta = {
      number,
      arabicName,
      englishName,
      transliteration,
      revelationType,
      totalAyahs,
      startingGlobalAyah: globalCursor,
      juz,
      startPage,
    };
    globalCursor += totalAyahs;
    return entry;
  }
);

export function findSurahByPage(pageNumber: number): SurahMeta {
  const clamped = Math.max(1, Math.min(604, Math.round(pageNumber)));
  const exactFirst = SURAHS_META.find((s) => s.startPage === clamped);
  if (exactFirst) {
    return exactFirst;
  }

  let matched = SURAHS_META[0];
  for (const s of SURAHS_META) {
    if (s.startPage < clamped) {
      matched = s;
    } else {
      break;
    }
  }
  return matched;
}
