import React from 'react';
import { BookOpen, Bookmark, Car, Settings, Sparkles, WifiOff } from 'lucide-react';
import { AppView, UiLanguage } from '../types/quran';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { t } from '../utils/i18n';

interface MobileNavProps {
  activeView: AppView;
  uiLanguage: UiLanguage;
  onSelectView: (view: AppView) => void;
  bookmarkCount: number;
  dueRevisionCount: number;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeView,
  uiLanguage,
  onSelectView,
  bookmarkCount,
  dueRevisionCount,
}) => {
  const isOnline = useOnlineStatus();

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-16 md:bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg border border-amber-700/30 bg-amber-600 px-3 py-2 text-xs font-medium text-white shadow-lg"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t(uiLanguage, 'offlineBanner')}</span>
        </div>
      )}

      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 items-center border-t border-[#E2E6E1] bg-white/95 backdrop-blur-md md:hidden dark:border-[#1F2B25] dark:bg-[#0B110E]/95"
      >
        <button
          type="button"
          onClick={() => onSelectView('study')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
            activeView === 'study'
              ? 'text-[#0B5D45] dark:text-[#22A87E]'
              : 'text-[#4B554E] dark:text-[#98A69D]'
          }`}
        >
          <BookOpen className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap">
            {t(uiLanguage, 'navStudy')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('hifz')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
            activeView === 'hifz'
              ? 'text-[#0B5D45] dark:text-[#22A87E]'
              : 'text-[#4B554E] dark:text-[#98A69D]'
          }`}
        >
          <Sparkles className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap">
            {t(uiLanguage, 'navHifzShort')}
            {dueRevisionCount > 0 ? ` (${dueRevisionCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('bookmarks')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
            activeView === 'bookmarks'
              ? 'text-[#0B5D45] dark:text-[#22A87E]'
              : 'text-[#4B554E] dark:text-[#98A69D]'
          }`}
        >
          <Bookmark className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap">
            {t(uiLanguage, 'navSavedShort')}
            {bookmarkCount > 0 ? ` (${bookmarkCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          data-testid="nav-settings-mobile"
          onClick={() => onSelectView('settings')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
            activeView === 'settings' || activeView === 'offline'
              ? 'text-[#0B5D45] dark:text-[#22A87E]'
              : 'text-[#4B554E] dark:text-[#98A69D]'
          }`}
        >
          <Settings className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap">
            {t(uiLanguage, 'navSettingsShort')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('carmode')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
            activeView === 'carmode'
              ? 'text-[#0B5D45] dark:text-[#22A87E]'
              : 'text-[#4B554E] dark:text-[#98A69D]'
          }`}
        >
          <Car className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium whitespace-nowrap">
            {t(uiLanguage, 'navCarShort')}
          </span>
        </button>
      </nav>
    </>
  );
};
