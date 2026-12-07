import { useCallback, useEffect, useState } from 'react';
import { Ayah, BookmarkItem, BookmarkTag, SurahMeta, TranslationCode } from '../types/quran';

const STORAGE_KEY = 'hafidhni_bookmarks_v1';

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
    } catch {
      // ignore storage quota errors
    }
  }, [bookmarks]);

  const isBookmarked = useCallback(
    (surahNumber: number, ayahNumber: number) =>
      bookmarks.some((b) => b.key === `${surahNumber}:${ayahNumber}`),
    [bookmarks]
  );

  const getBookmark = useCallback(
    (surahNumber: number, ayahNumber: number) =>
      bookmarks.find((b) => b.key === `${surahNumber}:${ayahNumber}`),
    [bookmarks]
  );

  const toggleBookmark = useCallback(
    (
      meta: SurahMeta,
      ayah: Ayah,
      translationCode: TranslationCode,
      tag: BookmarkTag = 'Memorizing',
      note = ''
    ) => {
      const key = `${meta.number}:${ayah.numberInSurah}`;
      setBookmarks((prev) => {
        const exists = prev.find((b) => b.key === key);
        if (exists) {
          return prev.filter((b) => b.key !== key);
        }
        const item: BookmarkItem = {
          key,
          surahNumber: meta.number,
          surahName: meta.transliteration,
          arabicSurahName: meta.arabicName,
          ayahNumber: ayah.numberInSurah,
          arabicText: ayah.arabicText,
          translationPreview:
            ayah.translations[translationCode] || ayah.translations.en || '',
          tag,
          note,
          createdAt: Date.now(),
        };
        return [item, ...prev];
      });
    },
    []
  );

  const updateBookmark = useCallback(
    (key: string, patch: Partial<Pick<BookmarkItem, 'tag' | 'note'>>) => {
      setBookmarks((prev) =>
        prev.map((item) => (item.key === key ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const removeBookmark = useCallback((key: string) => {
    setBookmarks((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const hydrateBookmarks = useCallback((incoming: BookmarkItem[]) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    setBookmarks((prev) => {
      const map = new Map<string, BookmarkItem>();
      for (const item of incoming) {
        if (item?.key) map.set(item.key, item);
      }
      for (const item of prev) {
        if (item?.key) map.set(item.key, item);
      }
      return Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
    });
  }, []);

  return {
    bookmarks,
    isBookmarked,
    getBookmark,
    toggleBookmark,
    updateBookmark,
    removeBookmark,
    hydrateBookmarks,
  };
}
