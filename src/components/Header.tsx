import React from 'react';
import { Car } from 'lucide-react';
import { AppView, UiLanguage } from '../types/quran';
import { t } from '../utils/i18n';

interface HeaderProps {
  activeView: AppView;
  uiLanguage: UiLanguage;
  onSelectView: (view: AppView) => void;
  bookmarkCount: number;
  offlineCount: number;
  dueRevisionCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  uiLanguage,
  onSelectView,
  bookmarkCount,
  offlineCount,
  dueRevisionCount,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E6E1] bg-[#F6F7F5]/95 backdrop-blur-md dark:border-[#1F2B25] dark:bg-[#0B110E]/95">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('study')}
          className="font-arabic text-2xl font-bold tracking-normal text-[#0B5D45] dark:text-[#22A87E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0B5D45]"
          aria-label="حفظني Home"
        >
          حفظني
        </button>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onSelectView('study')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'study'
                ? 'border-[#0B5D45] text-[#131A16] dark:border-[#22A87E] dark:text-[#EAF0EC]'
                : 'border-transparent text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D] dark:hover:text-[#EAF0EC]'
            }`}
          >
            {t(uiLanguage, 'navStudy')}
          </button>

          <button
            type="button"
            onClick={() => onSelectView('hifz')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'hifz'
                ? 'border-[#0B5D45] text-[#131A16] dark:border-[#22A87E] dark:text-[#EAF0EC]'
                : 'border-transparent text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D] dark:hover:text-[#EAF0EC]'
            }`}
          >
            {t(uiLanguage, 'navHifz')}{dueRevisionCount > 0 ? ` (${dueRevisionCount})` : ''}
          </button>

          <button
            type="button"
            onClick={() => onSelectView('bookmarks')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'bookmarks'
                ? 'border-[#0B5D45] text-[#131A16] dark:border-[#22A87E] dark:text-[#EAF0EC]'
                : 'border-transparent text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D] dark:hover:text-[#EAF0EC]'
            }`}
          >
            {t(uiLanguage, 'navBookmarks')}{bookmarkCount > 0 ? ` (${bookmarkCount})` : ''}
          </button>

          <button
            type="button"
            onClick={() => onSelectView('offline')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'offline'
                ? 'border-[#0B5D45] text-[#131A16] dark:border-[#22A87E] dark:text-[#EAF0EC]'
                : 'border-transparent text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D] dark:hover:text-[#EAF0EC]'
            }`}
          >
            {t(uiLanguage, 'navOffline')}{offlineCount > 0 ? ` (${offlineCount})` : ''}
          </button>

          <button
            type="button"
            data-testid="nav-settings-desktop"
            onClick={() => onSelectView('settings')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'settings'
                ? 'border-[#0B5D45] text-[#131A16] dark:border-[#22A87E] dark:text-[#EAF0EC]'
                : 'border-transparent text-[#4B554E] hover:text-[#131A16] dark:text-[#98A69D] dark:hover:text-[#EAF0EC]'
            }`}
          >
            {t(uiLanguage, 'navSettings')}
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onSelectView('carmode')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0B5D45] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D] dark:hover:bg-[#1B8E6A] whitespace-nowrap shrink-0"
          >
            <Car className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t(uiLanguage, 'navCarMode')}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
