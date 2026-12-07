import React from 'react';
import { Car, CheckCircle2, ShieldCheck, Smartphone, X } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface MobileCarGuideModalProps {
  open: boolean;
  onClose: () => void;
  onLaunchCarMode: () => void;
}

export const MobileCarGuideModal: React.FC<MobileCarGuideModalProps> = ({
  open,
  onClose,
  onLaunchCarMode,
}) => {
  if (!open) return null;

  const hasMediaSession =
    typeof navigator !== 'undefined' && 'mediaSession' in navigator;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-car-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2E6E1] bg-white p-6 shadow-2xl dark:border-[#1F2B25] dark:bg-[#131B17]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/hafidhni_car_artwork_1796636656134.jpg"
              alt="حفظني App Emblem"
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-xl object-cover border border-[#E2E6E1] dark:border-[#1F2B25]"
            />
            <div>
              <h2
                id="mobile-car-modal-title"
                className="font-display text-xl font-bold text-[#131A16] dark:text-[#EAF0EC]"
              >
                iOS, Android &amp; CarPlay Setup
              </h2>
              <p className="text-xs text-[#4B554E] dark:text-[#98A69D]">
                Install حفظني as a standalone app and connect to your vehicle display
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close iOS and Android Setup"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#E2E6E1] text-[#4B554E] hover:bg-[#EEF1EE] dark:border-[#1F2B25] dark:text-[#98A69D]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-4 dark:border-[#1F2B25] dark:bg-[#0B110E]">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              <Smartphone className="h-4 w-4 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
              <span>Install on iPhone (iOS Safari) &amp; Android (Chrome)</span>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#4B554E] dark:text-[#98A69D]">
              <li>
                <strong className="text-[#131A16] dark:text-[#EAF0EC]">Android:</strong> Tap Install App below or open Chrome menu → Add to Home Screen for full standalone offline support.
              </li>
              <li>
                <strong className="text-[#131A16] dark:text-[#EAF0EC]">iPhone / iPad:</strong> Open in Safari → tap Share → Add to Home Screen. Audio continues over Bluetooth with lock-screen verse metadata.
              </li>
            </ul>
            <div className="mt-3">
              <PWAInstallButton />
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-4 dark:border-[#1F2B25] dark:bg-[#0B110E]">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              <Car className="h-4 w-4 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
              <span>Apple CarPlay &amp; Android Auto Compatibility</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#4B554E] dark:text-[#98A69D]">
              حفظني binds directly to the MediaSession hardware bridge so your car&apos;s Now Playing screen displays Surah, Ayah, Sheikh name, and your recitation turn countdown—while steering-wheel controls run hands-free Voice Check loops. Native App Store/Play Store builds wrap the same audio state in Apple&apos;s CarPlay Audio Entitlement (Swift template UI) and Android Media3 MediaLibraryService.
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#0B5D45] dark:text-[#22A87E]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {hasMediaSession
                  ? 'Hardware MediaSession API active in this browser'
                  : 'MediaSession fallback active'}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E6E1] bg-[#F6F7F5] p-4 dark:border-[#1F2B25] dark:bg-[#0B110E]">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#131A16] dark:text-[#EAF0EC]">
              <ShieldCheck className="h-4 w-4 text-[#0B5D45] dark:text-[#22A87E]" aria-hidden="true" />
              <span>Textual Integrity &amp; Zero-Tracking Privacy</span>
            </div>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[#4B554E] dark:text-[#98A69D]">
              <li>Verified Hafs &apos;an &apos;Asim Uthmani script — never generated or altered by AI.</li>
              <li>Attributed translations &amp; tafsir sources shown below every verse.</li>
              <li>On-device voice recording &amp; speech checking — zero ads, zero tracking.</li>
            </ul>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLaunchCarMode();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B5D45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#084734] dark:bg-[#22A87E] dark:text-[#07110D]"
          >
            <Car className="h-4 w-4" aria-hidden="true" />
            <span>Open Car Mode</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-[#D4DBD5] px-4 py-2 text-sm font-medium text-[#131A16] hover:bg-[#EEF1EE] dark:border-[#24332C] dark:text-[#EAF0EC]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
