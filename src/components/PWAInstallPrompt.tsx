import React, { useEffect, useState } from 'react';
import { Download, MonitorSmartphone, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isEmbedded, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (!guideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideOpen]);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      {isInstallable ? (
        <button
          type="button"
          onClick={() => install()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8863c] px-2.5 py-1.5 text-xs font-bold text-[#120d0a] transition hover:bg-[#f09a56] cursor-pointer"
          title="Install Lukulu HQ App on this device"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Install App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-xs font-semibold text-[#f4eae0] transition hover:border-[#e8863c] hover:text-[#e8863c] cursor-pointer"
          title="How to install Lukulu HQ on Windows, Mac, or Mobile"
        >
          <MonitorSmartphone className="h-3.5 w-3.5 text-[#e8863c]" />
          <span className="hidden sm:inline">Install Desktop</span>
        </button>
      )}

      {guideOpen && (
        <div
          className="lukulu-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="lukulu-popover lukulu-modal-panel w-full max-w-md rounded-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8863c]">
                  Desktop &amp; Mobile App Install
                </div>
                <h3 className="mt-0.5 font-display text-lg font-bold text-[#f4eae0]">
                  Install Lukulu Recordings HQ
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-lg border border-[#463327] bg-[#211813] p-1.5 text-[#cbb8a4] hover:text-[#f4eae0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <p className="mt-3 text-xs leading-relaxed text-[#cbb8a4]">
                1. Tap the <strong className="text-[#f4eae0]">Share</strong> button in Safari.<br />
                2. Scroll down and tap <strong className="text-[#f4eae0]">Add to Home Screen</strong>.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#cbb8a4]">
                {isEmbedded && (
                  <p className="rounded-xl border border-[#b38b42]/40 bg-[#b38b42]/10 p-2.5 text-[#f4eae0]">
                    You are currently viewing inside a preview frame. Open the app URL directly in its own browser tab first so Windows/Mac can install it cleanly.
                  </p>
                )}
                <p>
                  <strong className="text-[#f4eae0]">Windows (Microsoft Edge / Chrome):</strong> Click the{' '}
                  <strong className="text-[#e8863c]">App available / Install</strong> icon in the right side of the address bar, or open{' '}
                  <strong className="text-[#f4eae0]">Menu (···) → Apps → Install Lukulu Recordings HQ</strong>.
                </p>
                <p>
                  <strong className="text-[#f4eae0]">macOS (Chrome / Edge / Safari):</strong> Use{' '}
                  <strong className="text-[#f4eae0]">Install Lukulu Recordings HQ</strong> in the address bar or{' '}
                  <strong className="text-[#f4eae0]">File → Add to Dock</strong> in Safari.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="lukulu-btn-primary mt-4 w-full rounded-[10px] py-2 text-xs font-bold text-[#120d0a] cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-16 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#b38b42]/50 bg-[#18120e] px-3 py-1.5 text-xs font-medium text-[#f4eae0] shadow-lg md:bottom-4">
      <span className="h-2 w-2 rounded-full bg-[#e8863c]" />
      Offline Mode — Cached label catalog &amp; workspace ready.
    </div>
  );
};
