import React, { useState } from 'react';
import { Bookmark, Check, Pause, Play, StickyNote } from 'lucide-react';
import {
  Ayah,
  AyahProgressRecord,
  BookmarkItem,
  BookmarkTag,
  PlaybackPhase,
  RecitationCheckResult,
  SurahMeta,
  TranslationCode,
} from '../types/quran';
import { TRANSLATION_LANGUAGES } from '../data/surahsMeta';
import { normalizeArabic, splitArabicWords } from '../utils/arabicMatching';

interface AyahListProps {
  surahMeta: SurahMeta;
  ayahs: Ayah[];
  translationCode: TranslationCode;
  showTransliteration: boolean;
  arabicFontSize: number;
  viewMode: 'cards' | 'mushaf';
  currentAyah: number;
  phase: PlaybackPhase;
  activeWordIndex: number;
  lastCheckResult: RecitationCheckResult | null;
  ayahProgress: Record<string, AyahProgressRecord>;
  bookmarks: BookmarkItem[];
  onPlayAyah: (ayahNumber: number) => void;
  onTogglePlayPause: () => void;
  onRateAyah: (ayahNumber: number, outcome: 'strong' | 'review') => void;
  onToggleBookmark: (ayah: Ayah, tag?: BookmarkTag, note?: string) => void;
  onUpdateBookmark: (key: string, patch: Partial<Pick<BookmarkItem, 'tag' | 'note'>>) => void;
}

const BOOKMARK_TAGS: BookmarkTag[] = ['Memorizing', 'Needs Review', 'Mastered', 'Favorite'];

export const AyahList: React.FC<AyahListProps> = ({
  surahMeta,
  ayahs,
  translationCode,
  showTransliteration,
  arabicFontSize,
  viewMode,
  currentAyah,
  phase,
  activeWordIndex,
  lastCheckResult,
  ayahProgress,
  bookmarks,
  onPlayAyah,
  onTogglePlayPause,
  onRateAyah,
  onToggleBookmark,
  onUpdateBookmark,
}) => {
  const [editingNoteKey, setEditingNoteKey] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [selectedWordInfo, setSelectedWordInfo] = useState<{
    ayahNumber: number;
    word: string;
    index: number;
  } | null>(null);

  const langInfo =
    TRANSLATION_LANGUAGES.find((l) => l.code === translationCode) || TRANSLATION_LANGUAGES[0];

  const isPlayingActive =
    phase === 'sheikh_reciting' || phase === 'user_turn' || phase === 'loading';

  if (viewMode === 'mushaf') {
    return (
      <div className="rounded-2xl border border-[#E2E6E1] bg-white p-6 sm:p-10 dark:border-[#1F2B25] dark:bg-[#131B17]">
        <div className="mb-4 flex items-center justify-between border-b border-[#E2E6E1] pb-2 text-xs text-[#4B554E] dark:border-[#1F2B25] dark:text-[#98A69D]">
          <span>
            Madani Mushaf · Juz {surahMeta.juz} · Page {surahMeta.startPage}
          </span>
          <span>Verified Uthmani Text (Hafs &apos;an &apos;Asim)</span>
        </div>
        {surahMeta.number !== 1 && surahMeta.number !== 9 && (
          <div
            dir="rtl"
            lang="ar"
            className="font-arabic mb-8 text-center text-2xl font-bold text-[#0B5D45] dark:text-[#22A87E]"
          >
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </div>
        )}
        <div
          dir="rtl"
          lang="ar"
          style={{ fontSize: `${arabicFontSize}px` }}
          className="font-arabic text-justify leading-[2.3] text-[#131A16] dark:text-[#EAF0EC]"
        >
          {ayahs.map((ayah) => {
            const isCurrent = ayah.numberInSurah === currentAyah && phase !== 'idle';
            const words = splitArabicWords(ayah.arabicText);
            return (
              <span
                key={ayah.numberInSurah}
                onClick={() => onPlayAyah(ayah.numberInSurah)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPlayAyah(ayah.numberInSurah);
                  }
                }}
                className={`inline cursor-pointer rounded-lg px-1.5 py-0.5 text-right transition-colors ${
                  isCurrent
                    ? 'bg-[#0B5D45]/10 text-[#0B5D45] dark:bg-[#22A87E]/15 dark:text-[#EAF0EC]'
                    : 'hover:bg-[#EEF1EE] dark:hover:bg-[#1B2620]'
                }`}
              >
                {words.map((w, wIdx) => {
                  const isActiveWord =
                    isCurrent && phase === 'sheikh_reciting' && activeWordIndex === wIdx;
                  return (
                    <span
                      key={wIdx}
                      className={
                        isActiveWord
                          ? 'rounded bg-[#A67C2E]/25 px-1 text-[#0B5D45] dark:bg-[#D9A74A]/30 dark:text-[#F7DFA4]'
                          : ''
                      }
                    >
                      {w}{' '}
                    </span>
                  );
                })}
                <span className="font-mono-tabular mx-1 inline-block text-sm font-semibold text-[#A67C2E] dark:text-[#D9A74A]">
                  ﴿{ayah.numberInSurah}﴾
                </span>
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="ayah-list">
      {surahMeta.number !== 1 && surahMeta.number !== 9 && (
        <div
          dir="rtl"
          lang="ar"
          className="font-arabic rounded-2xl border border-[#E2E6E1] bg-white py-4 text-center text-2xl font-bold text-[#0B5D45] dark:border-[#1F2B25] dark:bg-[#131B17] dark:text-[#22A87E]"
        >
          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
        </div>
      )}

      {ayahs.map((ayah) => {
        const key = `${surahMeta.number}:${ayah.numberInSurah}`;
        const bookmark = bookmarks.find((b) => b.key === key);
        const progress = ayahProgress[key];
        const isCurrent = ayah.numberInSurah === currentAyah && phase !== 'idle';
        const isThisPlaying = isCurrent && isPlayingActive;
        const words = splitArabicWords(ayah.arabicText);
        const missedSet = new Set(
          lastCheckResult?.ayahKey === key
            ? lastCheckResult.missedWords.map(normalizeArabic)
            : []
        );

        const translationText =
          ayah.translations[translationCode] ||
          ayah.translations.en ||
          'Translation loading...';

        const srsLabel =
          progress?.strength === 'strong'
            ? 'Strong Memory'
            : progress?.strength === 'review'
              ? 'Needs Review'
              : progress?.strength === 'learning'
                ? 'In Memorization'
                : null;

        return (
          <article
            key={ayah.numberInSurah}
            data-ayah={ayah.numberInSurah}
            className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
              isCurrent
                ? phase === 'user_turn'
                  ? 'border-[#A67C2E] bg-[#A67C2E]/6 dark:border-[#D9A74A] dark:bg-[#D9A74A]/8'
                  : 'border-[#0B5D45] bg-[#0B5D45]/5 dark:border-[#22A87E] dark:bg-[#22A87E]/8'
                : 'border-[#E2E6E1] bg-white dark:border-[#1F2B25] dark:bg-[#131B17]'
            }`}
          >
            {/* Header row: Ayah index + Juz/Page/SRS inline metadata + controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E6E1]/70 pb-3 dark:border-[#1F2B25]/80">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#4B554E] dark:text-[#98A69D]">
                <span className="font-mono-tabular font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                  {surahMeta.number}:{ayah.numberInSurah}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Juz {surahMeta.juz} · Pg {surahMeta.startPage}
                </span>
                {srsLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        progress?.strength === 'review'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-[#0B5D45] dark:text-[#22A87E]'
                      }`}
                    >
                      {srsLabel}
                    </span>
                  </>
                )}
                {isCurrent && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#0B5D45] dark:text-[#22A87E]">
                      {phase === 'user_turn'
                        ? 'Your Turn to Recite'
                        : phase === 'paused'
                          ? 'Paused'
                          : 'Reciting'}
                    </span>
                  </>
                )}
                {bookmark && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#8A6118] dark:text-[#E8C67A]">
                      Bookmarked · {bookmark.tag}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    isThisPlaying ? onTogglePlayPause() : onPlayAyah(ayah.numberInSurah)
                  }
                  aria-label={
                    isThisPlaying
                      ? `Pause Ayah ${ayah.numberInSurah}`
                      : `Play Ayah ${ayah.numberInSurah}`
                  }
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                    isThisPlaying
                      ? 'bg-[#0B5D45] text-white dark:bg-[#22A87E] dark:text-[#07110D]'
                      : 'border border-[#D4DBD5] text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620]'
                  }`}
                >
                  {isThisPlaying ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {isThisPlaying ? 'Pause' : 'Recite'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBookmark(ayah)}
                  aria-label={
                    bookmark
                      ? `Remove bookmark for Ayah ${ayah.numberInSurah}`
                      : `Bookmark Ayah ${ayah.numberInSurah}`
                  }
                  aria-pressed={Boolean(bookmark)}
                  className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors ${
                    bookmark
                      ? 'border-[#A67C2E] bg-[#A67C2E]/12 text-[#8A6118] dark:border-[#D9A74A] dark:bg-[#D9A74A]/15 dark:text-[#E8C67A]'
                      : 'border-[#D4DBD5] text-[#4B554E] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#98A69D] dark:hover:bg-[#1B2620]'
                  }`}
                >
                  <Bookmark
                    className="h-4 w-4"
                    fill={bookmark ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>

                {bookmark && (
                  <button
                    type="button"
                    onClick={() => {
                      if (editingNoteKey === key) {
                        setEditingNoteKey(null);
                      } else {
                        setEditingNoteKey(key);
                        setDraftNote(bookmark.note);
                      }
                    }}
                    aria-label={`Edit note for Ayah ${ayah.numberInSurah}`}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D4DBD5] text-[#4B554E] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#98A69D] dark:hover:bg-[#1B2620]"
                  >
                    <StickyNote className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Arabic Uthmani Text with Word-Level Highlighting */}
            <div
              dir="rtl"
              lang="ar"
              style={{ fontSize: `${arabicFontSize}px` }}
              className="font-arabic mt-4 flex flex-wrap justify-start gap-x-2 gap-y-1 text-right font-normal text-[#131A16] dark:text-[#EAF0EC]"
            >
              {words.map((word, wIdx) => {
                const isActiveWord =
                  isCurrent && phase === 'sheikh_reciting' && activeWordIndex === wIdx;
                const isMissed = missedSet.has(normalizeArabic(word));
                const isSelectedWord =
                  selectedWordInfo?.ayahNumber === ayah.numberInSurah &&
                  selectedWordInfo?.index === wIdx;

                return (
                  <button
                    key={wIdx}
                    type="button"
                    onClick={() =>
                      setSelectedWordInfo(
                        isSelectedWord
                          ? null
                          : { ayahNumber: ayah.numberInSurah, word, index: wIdx }
                      )
                    }
                    className={`rounded-md px-1 transition-colors focus-visible:outline-2 focus-visible:outline-[#0B5D45] ${
                      isActiveWord
                        ? 'bg-[#0B5D45]/15 text-[#0B5D45] dark:bg-[#22A87E]/25 dark:text-[#9DF2D5]'
                        : isMissed
                          ? 'bg-amber-500/20 underline decoration-amber-600 dark:bg-amber-400/20 dark:decoration-amber-400'
                          : isSelectedWord
                            ? 'bg-[#EEF1EE] dark:bg-[#1B2620]'
                            : 'hover:bg-[#EEF1EE]/80 dark:hover:bg-[#1B2620]/80'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            {/* Word-tap Vocabulary & SRS Quick Review Bar */}
            {selectedWordInfo?.ayahNumber === ayah.numberInSurah && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] px-3.5 py-2.5 text-xs dark:border-[#1F2B25] dark:bg-[#0B110E]">
                <div className="flex items-center gap-3">
                  <span
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-lg font-bold text-[#0B5D45] dark:text-[#22A87E]"
                  >
                    {selectedWordInfo.word}
                  </span>
                  <span className="text-[#4B554E] dark:text-[#98A69D]">
                    Word {selectedWordInfo.index + 1} · Root form:{' '}
                    <span dir="rtl" lang="ar" className="font-arabic font-semibold text-[#131A16] dark:text-[#EAF0EC]">
                      {normalizeArabic(selectedWordInfo.word)}
                    </span>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRateAyah(ayah.numberInSurah, 'strong')}
                    className="min-h-[34px] rounded-lg border border-[#0B5D45]/40 bg-white px-2.5 font-semibold text-[#0B5D45] hover:bg-[#0B5D45]/10 dark:border-[#22A87E]/40 dark:bg-[#131B17] dark:text-[#22A87E]"
                  >
                    Mark Strong
                  </button>
                  <button
                    type="button"
                    onClick={() => onRateAyah(ayah.numberInSurah, 'review')}
                    className="min-h-[34px] rounded-lg border border-amber-600/40 bg-white px-2.5 font-semibold text-amber-700 hover:bg-amber-50 dark:border-amber-400/40 dark:bg-[#131B17] dark:text-amber-400"
                  >
                    Needs Review
                  </button>
                </div>
              </div>
            )}

            {/* Optional Transliteration */}
            {showTransliteration && ayah.transliteration && (
              <p className="mt-3 text-sm italic text-[#4B554E] dark:text-[#98A69D]">
                {ayah.transliteration}
              </p>
            )}

            {/* Selected Attributed Multilingual Translation */}
            <div className="mt-3 max-w-3xl">
              <p
                dir={langInfo.direction}
                className="text-[15px] leading-relaxed text-[#2C3630] dark:text-[#C8D3CC]"
              >
                {translationText}
              </p>
              <div className="mt-1 text-[11px] text-[#6B766E] dark:text-[#7B8B82]">
                Source: {langInfo.label}
              </div>
            </div>

            {/* Bookmark Tag & Note Editor */}
            {bookmark && editingNoteKey === key && (
              <div className="mt-4 rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-3 dark:border-[#1F2B25] dark:bg-[#0B110E]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {BOOKMARK_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onUpdateBookmark(key, { tag })}
                      className={`min-h-[34px] rounded-lg px-2.5 text-xs font-medium transition-colors ${
                        bookmark.tag === tag
                          ? 'bg-[#0B5D45] text-white dark:bg-[#22A87E] dark:text-[#07110D]'
                          : 'bg-white text-[#4B554E] border border-[#E2E6E1] dark:bg-[#131B17] dark:text-[#98A69D] dark:border-[#1F2B25]'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                <div className="mt-2.5 flex gap-2">
                  <label htmlFor={`note-${key}`} className="sr-only">
                    Memorization note for Ayah {ayah.numberInSurah}
                  </label>
                  <input
                    id={`note-${key}`}
                    type="text"
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder="Add tajweed or memorization reminder..."
                    className="min-h-[40px] flex-1 rounded-lg border border-[#E2E6E1] bg-white px-3 text-sm text-[#131A16] dark:border-[#1F2B25] dark:bg-[#131B17] dark:text-[#EAF0EC]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateBookmark(key, { note: draftNote });
                      setEditingNoteKey(null);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-[#0B5D45] px-3 text-xs font-semibold text-white dark:bg-[#22A87E] dark:text-[#07110D]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save</span>
                  </button>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
};
