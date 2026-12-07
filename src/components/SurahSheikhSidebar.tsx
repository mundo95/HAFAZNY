import React, { useMemo, useState } from 'react';
import { BookMarked, Check, Search, Volume2 } from 'lucide-react';
import { findSurahByPage, SURAHS_META } from '../data/surahsMeta';
import { SHEIKHS } from '../data/sheikhs';
import { BUNDLED_SURAHS } from '../data/bundledSurahs';
import {
  Ayah,
  LastReadPosition,
  OfflinePackage,
  RecitationStyle,
  Sheikh,
  SurahMeta,
  UiLanguage,
} from '../types/quran';
import { normalizeArabic, searchVerses } from '../utils/arabicMatching';
import { t } from '../utils/i18n';

interface SurahSheikhSidebarProps {
  uiLanguage?: UiLanguage;
  selectedSurah: SurahMeta;
  selectedSheikh: Sheikh;
  currentAyahs: Ayah[];
  lastRead: LastReadPosition | null;
  onSelectSurah: (surahNumber: number) => void;
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
  onSelectSheikh: (sheikhId: string) => void;
  offlinePackages: OfflinePackage[];
}

export const SurahSheikhSidebar: React.FC<SurahSheikhSidebarProps> = ({
  uiLanguage = 'en',
  selectedSurah,
  selectedSheikh,
  currentAyahs,
  lastRead,
  onSelectSurah,
  onJumpToAyah,
  onSelectSheikh,
  offlinePackages,
}) => {
  const [sidebarTab, setSidebarTab] = useState<'surahs' | 'sheikhs'>('surahs');
  const [surahQuery, setSurahQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'All' | 'Meccan' | 'Medinan'>('All');
  const [juzFilter, setJuzFilter] = useState<number>(0);
  const [pageJumpInput, setPageJumpInput] = useState('');
  const [sheikhStyleFilter, setSheikhStyleFilter] = useState<'All' | RecitationStyle>('All');

  const searchableCollections = useMemo(() => {
    return {
      ...BUNDLED_SURAHS,
      [selectedSurah.number]: currentAyahs,
    };
  }, [selectedSurah.number, currentAyahs]);

  const verseHits = useMemo(() => {
    return searchVerses(surahQuery, SURAHS_META, searchableCollections, 8);
  }, [surahQuery, searchableCollections]);

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    const normQ = normalizeArabic(surahQuery);
    return SURAHS_META.filter((s) => {
      if (revelationFilter !== 'All' && s.revelationType !== revelationFilter) return false;
      if (juzFilter > 0 && s.juz !== juzFilter) return false;
      if (!q) return true;
      return (
        s.transliteration.toLowerCase().includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.arabicName.includes(q) ||
        (normQ.length >= 2 && normalizeArabic(s.arabicName).includes(normQ)) ||
        String(s.number) === q
      );
    });
  }, [surahQuery, revelationFilter, juzFilter]);

  const filteredSheikhs = useMemo(() => {
    return SHEIKHS.filter((sh) =>
      sheikhStyleFilter === 'All' ? true : sh.style === sheikhStyleFilter
    );
  }, [sheikhStyleFilter]);

  const isSurahOfflineReady = (surahNum: number) =>
    Boolean(BUNDLED_SURAHS[surahNum]) ||
    offlinePackages.some((pkg) => pkg.surahNumber === surahNum);

  const lastReadMeta = lastRead
    ? SURAHS_META.find((s) => s.number === lastRead.surahNumber)
    : null;

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(pageJumpInput);
    if (!Number.isFinite(num) || num < 1) return;
    const matched = findSurahByPage(num);
    onSelectSurah(matched.number);
    setPageJumpInput('');
  };

  return (
    <aside
      aria-label="Surahs and Reciters"
      className="flex flex-col rounded-2xl border border-[#E2E6E1] bg-white dark:border-[#1F2B25] dark:bg-[#131B17]"
    >
      {/* Active Sheikh quick bar */}
      <div className="border-b border-[#E2E6E1] p-4 dark:border-[#1F2B25]">
        <div className="text-xs font-medium text-[#4B554E] dark:text-[#98A69D]">
          {t(uiLanguage, 'activeReciter')}
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              {uiLanguage === 'ar' ? selectedSheikh.arabicName : selectedSheikh.name}
            </div>
            <div className="text-xs text-[#4B554E] dark:text-[#98A69D]">
              {uiLanguage === 'ar' ? selectedSheikh.name : selectedSheikh.arabicName} · {selectedSheikh.style}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarTab('sheikhs')}
            className="min-h-[36px] rounded-lg border border-[#D4DBD5] px-3 py-1.5 text-xs font-medium text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620] whitespace-nowrap shrink-0"
          >
            {t(uiLanguage, 'changeReciter')}
          </button>
        </div>
      </div>

      {/* Resume Last Read Banner */}
      {lastRead && lastReadMeta && (
        <div className="border-b border-[#E2E6E1] bg-[#F6F7F5] px-4 py-2.5 dark:border-[#1F2B25] dark:bg-[#0B110E]">
          <button
            type="button"
            onClick={() => onJumpToAyah(lastRead.surahNumber, lastRead.ayahNumber)}
            className="flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-[#0B5D45] hover:underline dark:text-[#22A87E]"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <BookMarked className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {t(uiLanguage, 'resumePrefix')}{' '}
                {uiLanguage === 'ar' ? lastReadMeta.arabicName : lastReadMeta.transliteration}{' '}
                {lastRead.surahNumber}:{lastRead.ayahNumber} · Pg {lastRead.page}
              </span>
            </span>
            <span className="shrink-0 font-semibold">{t(uiLanguage, 'open')}</span>
          </button>
        </div>
      )}

      {/* Segmented switcher: Surahs vs Sheikhs */}
      <div className="p-3 pb-0">
        <div
          role="tablist"
          aria-label="Browse Surahs or Sheikhs"
          className="grid grid-cols-2 gap-1 rounded-xl bg-[#EEF1EE] p-1 dark:bg-[#0E1512]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sidebarTab === 'surahs'}
            onClick={() => setSidebarTab('surahs')}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              sidebarTab === 'surahs'
                ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#1B2620] dark:text-[#EAF0EC]'
                : 'text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D] dark:hover:text-[#EAF0EC]'
            }`}
          >
            {t(uiLanguage, 'surahsTab')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sidebarTab === 'sheikhs'}
            onClick={() => setSidebarTab('sheikhs')}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              sidebarTab === 'sheikhs'
                ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#1B2620] dark:text-[#EAF0EC]'
                : 'text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D] dark:hover:text-[#EAF0EC]'
            }`}
          >
            {t(uiLanguage, 'sheikhsTab')} ({SHEIKHS.length})
          </button>
        </div>
      </div>

      {sidebarTab === 'surahs' ? (
        <div className="flex flex-col p-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B554E] dark:text-[#98A69D]"
              aria-hidden="true"
            />
            <label htmlFor="surah-search" className="sr-only">
              Search Surahs or Arabic verses
            </label>
            <input
              id="surah-search"
              type="text"
              value={surahQuery}
              onChange={(e) => setSurahQuery(e.target.value)}
              placeholder={t(uiLanguage, 'searchPlaceholder')}
              className="min-h-[44px] w-full rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] ps-9 pe-3 text-sm text-[#131A16] placeholder:text-[#6B766E] focus:border-[#0B5D45] focus:outline-none dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#EAF0EC] dark:focus:border-[#22A87E]"
            />
          </div>

          {/* Juz (1-30) & Madani Page (1-604) Navigation */}
          <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2">
            <div>
              <label htmlFor="juz-filter" className="sr-only">
                Filter by Juz
              </label>
              <select
                id="juz-filter"
                value={juzFilter}
                onChange={(e) => setJuzFilter(Number(e.target.value))}
                className="min-h-[38px] w-full rounded-lg border border-[#E2E6E1] bg-[#F6F7F5] px-2.5 text-xs font-medium text-[#131A16] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
              >
                <option value={0}>{t(uiLanguage, 'allJuz')}</option>
                {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                  <option key={j} value={j}>
                    {t(uiLanguage, 'juzLabel')} {j}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={handlePageJump} className="flex items-center gap-1">
              <label htmlFor="mushaf-page-jump" className="sr-only">
                Jump to Madani Page 1 to 604
              </label>
              <input
                id="mushaf-page-jump"
                type="number"
                min={1}
                max={604}
                value={pageJumpInput}
                onChange={(e) => setPageJumpInput(e.target.value)}
                placeholder={t(uiLanguage, 'pagePlaceholder')}
                className="font-mono-tabular min-h-[38px] w-24 rounded-lg border border-[#E2E6E1] bg-[#F6F7F5] px-2 text-xs text-[#131A16] placeholder:text-[#6B766E] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
              />
              <button
                type="submit"
                className="min-h-[38px] rounded-lg border border-[#D4DBD5] px-2.5 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620]"
              >
                {t(uiLanguage, 'go')}
              </button>
            </form>
          </div>

          <div className="mt-2.5 flex items-center gap-1 rounded-lg bg-[#F6F7F5] p-1 dark:bg-[#0B110E]">
            {(['All', 'Meccan', 'Medinan'] as const).map((rev) => (
              <button
                key={rev}
                type="button"
                onClick={() => setRevelationFilter(rev)}
                className={`flex-1 min-h-[34px] rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  revelationFilter === rev
                    ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#1B2620] dark:text-[#EAF0EC]'
                    : 'text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D]'
                }`}
              >
                {rev}
              </button>
            ))}
          </div>

          {/* Diacritics-Insensitive Verse Search Hits */}
          {verseHits.length > 0 && (
            <div
              data-testid="verse-search-hits"
              className="mt-3 rounded-xl border border-[#0B5D45]/30 bg-[#0B5D45]/5 p-2.5 dark:border-[#22A87E]/30 dark:bg-[#22A87E]/10"
            >
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#0B5D45] dark:text-[#22A87E]">
                Verse Matches ({verseHits.length})
              </div>
              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                {verseHits.map((hit) => (
                  <button
                    key={`${hit.surahNumber}:${hit.ayahNumber}`}
                    type="button"
                    onClick={() => onJumpToAyah(hit.surahNumber, hit.ayahNumber)}
                    className="w-full rounded-lg bg-white p-2 text-left transition-colors hover:bg-[#EEF1EE] dark:bg-[#131B17] dark:hover:bg-[#1B2620]"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#0B5D45] dark:text-[#22A87E]">
                      <span>
                        {hit.surahName} {hit.surahNumber}:{hit.ayahNumber}
                      </span>
                      <span className="font-arabic text-xs">{hit.arabicSurahName}</span>
                    </div>
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic mt-1 truncate text-right text-sm text-[#131A16] dark:text-[#EAF0EC]"
                    >
                      {hit.arabicText}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-3 max-h-[420px] space-y-1 overflow-y-auto pr-1">
            {filteredSurahs.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#4B554E] dark:text-[#98A69D]">
                No Surahs match "{surahQuery}".
              </div>
            ) : (
              filteredSurahs.map((s) => {
                const active = s.number === selectedSurah.number;
                const readyOffline = isSurahOfflineReady(s.number);
                return (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => onSelectSurah(s.number)}
                    className={`flex w-full min-h-[52px] items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'bg-[#0B5D45] text-white dark:bg-[#22A87E] dark:text-[#07110D]'
                        : 'hover:bg-[#EEF1EE] text-[#131A16] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`font-mono-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                          active
                            ? 'bg-white/15 text-white dark:bg-[#07110D]/15 dark:text-[#07110D]'
                            : 'bg-[#F6F7F5] text-[#4B554E] dark:bg-[#0B110E] dark:text-[#98A69D]'
                        }`}
                      >
                        {s.number}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">
                          {s.transliteration}
                        </div>
                        <div
                          className={`truncate text-xs ${
                            active
                              ? 'text-white/80 dark:text-[#07110D]/80'
                              : 'text-[#4B554E] dark:text-[#98A69D]'
                          }`}
                        >
                          {s.totalAyahs} Ayahs · Juz {s.juz} · Pg {s.startPage}
                          {readyOffline ? ' · Offline' : ''}
                        </div>
                      </div>
                    </div>
                    <span className="font-arabic shrink-0 text-base font-bold">
                      {s.arabicName}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col p-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F6F7F5] p-1 dark:bg-[#0B110E]">
            {(['All', 'Murattal', "Mu'allim", 'Mujawwad'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSheikhStyleFilter(st)}
                className={`flex-1 min-h-[34px] rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  sheikhStyleFilter === st
                    ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#1B2620] dark:text-[#EAF0EC]'
                    : 'text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="mt-3 max-h-[480px] space-y-1.5 overflow-y-auto pr-1">
            {filteredSheikhs.map((sh) => {
              const active = sh.id === selectedSheikh.id;
              const hasOfflineForCurrentSurah = offlinePackages.some(
                (p) => p.sheikhId === sh.id && p.surahNumber === selectedSurah.number
              );
              return (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => onSelectSheikh(sh.id)}
                  className={`flex w-full min-h-[56px] items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#0B5D45] bg-[#0B5D45]/8 text-[#131A16] dark:border-[#22A87E] dark:bg-[#22A87E]/12 dark:text-[#EAF0EC]'
                      : 'border-transparent hover:bg-[#EEF1EE] text-[#131A16] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{sh.name}</span>
                      {active && (
                        <Check
                          className="h-4 w-4 shrink-0 text-[#0B5D45] dark:text-[#22A87E]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
                      {sh.arabicName} · {sh.style} · {sh.country}
                      {hasOfflineForCurrentSurah ? ' · Cached' : ''}
                    </div>
                  </div>
                  <Volume2
                    className={`h-4 w-4 shrink-0 ${
                      active
                        ? 'text-[#0B5D45] dark:text-[#22A87E]'
                        : 'text-[#6B766E] dark:text-[#718077]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
};
