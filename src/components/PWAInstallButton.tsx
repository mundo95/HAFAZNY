import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  onOpenGuide?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  onOpenGuide,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B5D45] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D] dark:hover:bg-[#1B8E6A] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DBD5] bg-white px-4 py-2 text-sm font-medium text-[#131A16] transition-colors hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#131B17] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620] whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#E2E6E1] bg-white p-6 shadow-xl dark:border-[#1F2B25] dark:bg-[#131B17]">
              <h3
                id="ios-install-title"
                className="font-display text-lg font-semibold text-[#131A16] dark:text-[#EAF0EC]"
              >
                Install حفظني on iPhone &amp; iPad
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-[#4B554E] dark:text-[#98A69D]">
                <li>1. Tap the Share button in the Safari toolbar.</li>
                <li>2. Scroll down and tap Add to Home Screen.</li>
                <li>3. Launch حفظني from your home screen for offline audio and CarPlay lock-screen controls.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-lg bg-[#0B5D45] px-4 py-2 text-sm font-medium text-white hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <button
      type="button"
      onClick={() => (onOpenGuide ? onOpenGuide() : setShowIOSGuide(true))}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4DBD5] bg-white px-4 py-2 text-sm font-medium text-[#131A16] transition-colors hover:bg-[#EEF1EE] dark:border-[#24332C] dark:bg-[#131B17] dark:text-[#EAF0EC] dark:hover:bg-[#1B2620] whitespace-nowrap shrink-0"
    >
      <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{compact ? 'Mobile App' : 'iOS & Android Install'}</span>
    </button>
  );
};
