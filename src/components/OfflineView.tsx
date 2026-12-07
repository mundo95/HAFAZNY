import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, HardDrive, Trash2 } from 'lucide-react';
import { SURAHS_META } from '../data/surahsMeta';
import { SHEIKHS } from '../data/sheikhs';
import { BUNDLED_SURAHS } from '../data/bundledSurahs';
import { OfflinePackage, Sheikh, SurahMeta, TranslationCode, UiLanguage } from '../types/quran';
import { formatBytes } from '../utils/offlineStorage';
import { t } from '../utils/i18n';

interface OfflineViewProps {
  uiLanguage?: UiLanguage;
  selectedSurah: SurahMeta;
  selectedSheikh: Sheikh;
  translationCode: TranslationCode;
  offlinePackages: OfflinePackage[];
  downloadingId: string | null;
  downloadProgress: { completed: number; total: number } | null;
  onDownloadSurah: (surah: SurahMeta, sheikh: Sheikh) => Promise<void>;
  onDeletePackage: (pkgId: string) => Promise<void>;
  onSelectSheikh: (sheikhId: string) => void;
  onOpenSurah: (surahNumber: number) => void;
}

export const OfflineView: React.FC<OfflineViewProps> = ({
  uiLanguage = 'en',
  selectedSurah,
  selectedSheikh,
  offlinePackages,
  downloadingId,
  downloadProgress,
  onDownloadSurah,
  onDeletePackage,
  onSelectSheikh,
  onOpenSurah,
}) => {
  const [search, setSearch] = useState('');

  const totalBytes = useMemo(
    () => offlinePackages.reduce((acc, p) => acc + p.byteSize, 0),
    [offlinePackages]
  );

  const recommendedSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = q
      ? SURAHS_META.filter(
          (s) =>
            s.transliteration.toLowerCase().includes(q) ||
            s.englishName.toLowerCase().includes(q) ||
            String(s.number) === q
        )
      : SURAHS_META.filter(
          (s) =>
            s.number === selectedSurah.number ||
            Boolean(BUNDLED_SURAHS[s.number]) ||
            [18, 36, 55, 56, 67, 78, 87].includes(s.number)
        );
    return base.slice(0, 24);
  }, [search, selectedSurah.number]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#131A16] dark:text-[#EAF0EC]">
            {t(uiLanguage, 'offlineTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#4B554E] dark:text-[#98A69D]">
            {t(uiLanguage, 'offlineSubtitle')}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3 rounded-xl border border-[#E2E6E1] bg-white px-4 py-3 dark:border-[#1F2B25] dark:bg-[#131B17]">
          <HardDrive className="h-5 w-5 shrink-0 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
          <div className="whitespace-nowrap">
            <div className="font-mono-tabular text-sm font-bold text-[#131A16] dark:text-[#EAF0EC]">
              {offlinePackages.length} Saved · {formatBytes(totalBytes)}
            </div>
            <div className="text-xs text-[#4B554E] dark:text-[#98A69D]">
              11 Core Surahs pre-bundled
            </div>
          </div>
        </div>
      </div>

      {/* Downloaded Packages Section */}
      <section className="rounded-2xl border border-[#E2E6E1] bg-white p-5 sm:p-6 dark:border-[#1F2B25] dark:bg-[#131B17]">
        <h2 className="font-display text-lg font-semibold text-[#131A16] dark:text-[#EAF0EC]">
          Downloaded on This Device
        </h2>

        {offlinePackages.length === 0 ? (
          <p className="mt-2 text-sm text-[#4B554E] dark:text-[#98A69D]">
            No Sheikh audio packs downloaded yet. Pick a Surah below to save its audio verses offline.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#E2E6E1] dark:divide-[#1F2B25]" data-testid="offline-packages-list">
            {offlinePackages.map((pkg) => (
              <div
                key={pkg.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                    <CheckCircle2
                      className="h-4 w-4 text-[#0B5D45] dark:text-[#22A87E]"
                      aria-hidden="true"
                    />
                    <span>
                      {pkg.surahNumber}. {pkg.surahName} ({pkg.arabicSurahName})
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
                    {pkg.sheikhName} · <span className="font-mono-tabular">{pkg.ayahCount}</span> Ayahs ·{' '}
                    <span className="font-mono-tabular">{formatBytes(pkg.byteSize)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenSurah(pkg.surahNumber)}
                    className="min-h-[40px] rounded-lg border border-[#D4DBD5] px-3.5 text-xs font-semibold text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620]"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePackage(pkg.id)}
                    aria-label={`Remove offline package ${pkg.surahName}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#D4DBD5] text-[#4B554E] hover:bg-red-50 hover:text-red-600 dark:border-[#24332C] dark:text-[#98A69D]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Download Manager */}
      <section className="rounded-2xl border border-[#E2E6E1] bg-white p-5 sm:p-6 dark:border-[#1F2B25] dark:bg-[#131B17]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              Download Surahs for Offline Playback
            </h2>
            <p className="text-xs text-[#4B554E] dark:text-[#98A69D]">
              Audio will be saved for the selected Sheikh below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="offline-sheikh-select" className="sr-only">
              Select Sheikh for Offline Download
            </label>
            <select
              id="offline-sheikh-select"
              value={selectedSheikh.id}
              onChange={(e) => onSelectSheikh(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] px-3 text-xs font-semibold text-[#131A16] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
            >
              {SHEIKHS.map((sh) => (
                <option key={sh.id} value={sh.id}>
                  {sh.name} ({sh.style})
                </option>
              ))}
            </select>

            <label htmlFor="offline-surah-filter" className="sr-only">
              Filter Surahs to download
            </label>
            <input
              id="offline-surah-filter"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find any of 114 Surahs..."
              className="min-h-[42px] rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] px-3 text-xs text-[#131A16] dark:border-[#1F2B25] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {recommendedSurahs.map((surah) => {
            const pkgId = `${selectedSheikh.id}:${surah.number}`;
            const saved = offlinePackages.some((p) => p.id === pkgId);
            const isDownloading = downloadingId === pkgId;

            return (
              <div
                key={surah.number}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E6E1] p-3.5 dark:border-[#1F2B25]"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                    {surah.number}. {surah.transliteration}{' '}
                    <span className="font-arabic font-bold">({surah.arabicName})</span>
                  </div>
                  <div className="text-xs text-[#4B554E] dark:text-[#98A69D]">
                    {surah.totalAyahs} Ayahs · {surah.revelationType}
                  </div>
                </div>

                {saved ? (
                  <span className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#0B5D45] dark:text-[#22A87E] whitespace-nowrap">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Saved</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={Boolean(downloadingId)}
                    onClick={() => onDownloadSurah(surah, selectedSheikh)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B5D45] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#084734] disabled:opacity-50 dark:bg-[#22A87E] dark:text-[#07110D] whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isDownloading && downloadProgress
                        ? `${downloadProgress.completed}/${downloadProgress.total}`
                        : 'Save Offline'}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
