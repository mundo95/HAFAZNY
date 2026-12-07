import React, { useMemo, useState } from 'react';
import { Bookmark, Play, Trash2 } from 'lucide-react';
import { BookmarkItem, BookmarkTag, UiLanguage } from '../types/quran';
import { t } from '../utils/i18n';

interface BookmarksViewProps {
  uiLanguage?: UiLanguage;
  bookmarks: BookmarkItem[];
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
  onUpdateBookmark: (key: string, patch: Partial<Pick<BookmarkItem, 'tag' | 'note'>>) => void;
  onRemoveBookmark: (key: string) => void;
  onGoToStudy: () => void;
}

const FILTER_TAGS: Array<'All' | BookmarkTag> = [
  'All',
  'Memorizing',
  'Needs Review',
  'Mastered',
  'Favorite',
];

export const BookmarksView: React.FC<BookmarksViewProps> = ({
  uiLanguage = 'en',
  bookmarks,
  onJumpToAyah,
  onUpdateBookmark,
  onRemoveBookmark,
  onGoToStudy,
}) => {
  const [filterTag, setFilterTag] = useState<'All' | BookmarkTag>('All');

  const filtered = useMemo(() => {
    if (filterTag === 'All') return bookmarks;
    return bookmarks.filter((b) => b.tag === filterTag);
  }, [bookmarks, filterTag]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#131A16] dark:text-[#EAF0EC]">
            {t(uiLanguage, 'bookmarksTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#4B554E] dark:text-[#98A69D]">
            {t(uiLanguage, 'bookmarksSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl bg-[#EEF1EE] p-1 dark:bg-[#131B17]">
          {FILTER_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setFilterTag(tag)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filterTag === tag
                  ? 'bg-white text-[#131A16] shadow-sm dark:bg-[#22A87E] dark:text-[#07110D]'
                  : 'text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6E1] bg-white p-10 text-center dark:border-[#1F2B25] dark:bg-[#131B17]">
          <Bookmark
            className="mx-auto h-8 w-8 text-[#4B554E] dark:text-[#98A69D]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-lg font-semibold text-[#131A16] dark:text-[#EAF0EC]">
            {bookmarks.length === 0
              ? 'No Bookmarked Verses Yet'
              : `No Verses Tagged "${filterTag}"`}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#4B554E] dark:text-[#98A69D]">
            Tap the bookmark button on any Ayah during study to save it with a memorization status and personal notes.
          </p>
          <button
            type="button"
            onClick={onGoToStudy}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#0B5D45] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D]"
          >
            Browse Surahs
          </button>
        </div>
      ) : (
        <div className="space-y-3" data-testid="bookmarks-list">
          {filtered.map((item) => (
            <article
              key={item.key}
              className="rounded-2xl border border-[#E2E6E1] bg-white p-5 sm:p-6 dark:border-[#1F2B25] dark:bg-[#131B17]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6E1]/70 pb-3 dark:border-[#1F2B25]">
                <div className="text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                  {item.surahName} ({item.arabicSurahName}) · Ayah{' '}
                  <span className="font-mono-tabular">{item.ayahNumber}</span>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor={`bm-tag-${item.key}`} className="sr-only">
                    Status for {item.surahName} Ayah {item.ayahNumber}
                  </label>
                  <select
                    id={`bm-tag-${item.key}`}
                    value={item.tag}
                    onChange={(e) =>
                      onUpdateBookmark(item.key, { tag: e.target.value as BookmarkTag })
                    }
                    className="min-h-[40px] rounded-lg border border-[#D4DBD5] bg-[#F6F7F5] px-2.5 text-xs font-semibold text-[#131A16] dark:border-[#24332C] dark:bg-[#0B110E] dark:text-[#EAF0EC]"
                  >
                    {(['Memorizing', 'Needs Review', 'Mastered', 'Favorite'] as BookmarkTag[]).map(
                      (t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      )
                    )}
                  </select>

                  <button
                    type="button"
                    onClick={() => onJumpToAyah(item.surahNumber, item.ayahNumber)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B5D45] px-3.5 text-xs font-semibold text-white hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D]"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Practice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(item.key)}
                    aria-label={`Delete bookmark ${item.surahName} Ayah ${item.ayahNumber}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#D4DBD5] text-[#4B554E] hover:bg-red-50 hover:text-red-600 dark:border-[#24332C] dark:text-[#98A69D] dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p
                dir="rtl"
                lang="ar"
                className="font-arabic mt-4 text-right text-2xl text-[#131A16] dark:text-[#EAF0EC]"
              >
                {item.arabicText}
              </p>

              {item.translationPreview && (
                <p className="mt-2 text-sm text-[#4B554E] dark:text-[#98A69D]">
                  {item.translationPreview}
                </p>
              )}

              {item.note && (
                <p className="mt-3 rounded-lg bg-[#F6F7F5] px-3 py-2 text-xs text-[#2C3630] dark:bg-[#0B110E] dark:text-[#C8D3CC]">
                  Note: {item.note}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
