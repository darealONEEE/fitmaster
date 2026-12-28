import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Download, Monitor, Share, Smartphone, X } from 'lucide-react';
import { DevicePlatform, usePwaInstall } from '../../lib/pwaInstall';

interface Props {
  onClose: () => void;
}

export default function InstallPwaModal({ onClose }: Props) {
  const { canPromptNatively, isInstalled, platform, triggerNativeInstall } = usePwaInstall();
  const [activeTab, setActiveTab] = useState<DevicePlatform>(platform);
  const [installing, setInstalling] = useState(false);

  const handleNativeInstall = async () => {
    setInstalling(true);
    try {
      const outcome = await triggerNativeInstall();
      if (outcome === 'accepted') {
        onClose();
      }
    } finally {
      setInstalling(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] m-0 flex items-center justify-center bg-[#071426]/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-md overflow-hidden p-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Brand Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#AAC4F5]/60 bg-[#E3F2FD]/70 p-5 dark:border-[#0D47A1]/60 dark:bg-[#0D47A1]/30">
          <div className="flex items-center gap-3.5">
            <img
              src="/icons/icon-192.png"
              alt="FitMaster App Icon"
              className="h-12 w-12 rounded-xl border border-[#AAC4F5] shadow-sm"
            />
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
                Installable Offline PWA
              </span>
              <h3 className="font-display text-lg font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                Download FitMaster App
              </h3>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="btn-ghost p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {isInstalled ? (
            <div className="rounded-xl border border-[#2196F3] bg-[#E3F2FD]/65 p-4 text-center dark:bg-[#0D47A1]/30">
              <CheckCircle2 className="mx-auto h-7 w-7 text-[#2196F3]" />
              <p className="mt-2 font-display text-sm font-bold text-[#0D47A1] dark:text-[#E3F2FD]">
                FitMaster is already installed!
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-[#AAC4F5]">
                Open it anytime from your Home Screen or Apps menu — even offline in the gym.
              </p>
            </div>
          ) : (
            <>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-[#AAC4F5]">
                Install FitMaster directly on your phone or computer for full-screen gym mode, instant launch from your Home Screen, and <strong>100% offline</strong> access to your workout plan, rest timer, plate calculator, and 2-stage anatomical form guides.
              </p>

              {/* Native 1-Tap Install Button when browser supports beforeinstallprompt */}
              {canPromptNatively && (
                <button
                  type="button"
                  disabled={installing}
                  onClick={handleNativeInstall}
                  className="btn-primary w-full py-3 text-sm"
                >
                  <Download className="h-4 w-4" />
                  {installing ? 'Opening Install Prompt...' : 'Install FitMaster Now (1-Tap)'}
                </button>
              )}

              {/* Platform Switcher */}
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#E3F2FD]/70 p-1 dark:bg-[#071426]">
                <button
                  type="button"
                  onClick={() => setActiveTab('android')}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition-colors ${
                    activeTab === 'android'
                      ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                      : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" /> Android
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ios')}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition-colors ${
                    activeTab === 'ios'
                      ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                      : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                  }`}
                >
                  <Share className="h-3.5 w-3.5" /> iPhone / iPad
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('desktop')}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition-colors ${
                    activeTab === 'desktop'
                      ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                      : 'text-[#0D47A1] dark:text-[#AAC4F5]'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" /> Desktop
                </button>
              </div>

              {/* Device-Specific 2-Step Instructions */}
              <div className="rounded-xl border border-[#AAC4F5]/70 bg-[#F4F9FE] p-4 dark:border-[#0D47A1]/60 dark:bg-[#071426]">
                {activeTab === 'ios' && (
                  <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[#0B1F3A] dark:text-[#E3F2FD]">
                    <li>
                      Open FitMaster in <strong>Safari</strong> on your iPhone or iPad.
                    </li>
                    <li>
                      Tap the <strong>Share</strong> button (square with upward arrow) at the bottom of Safari.
                    </li>
                    <li>
                      Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                    </li>
                  </ol>
                )}

                {activeTab === 'android' && (
                  <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[#0B1F3A] dark:text-[#E3F2FD]">
                    <li>
                      Open FitMaster in <strong>Chrome</strong> or <strong>Edge</strong> on Android.
                    </li>
                    <li>
                      Tap the <strong>⋮ Menu</strong> button in the top-right corner.
                    </li>
                    <li>
                      Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) and confirm <strong>Install</strong>.
                    </li>
                  </ol>
                )}

                {activeTab === 'desktop' && (
                  <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[#0B1F3A] dark:text-[#E3F2FD]">
                    <li>
                      In <strong>Chrome</strong> or <strong>Edge</strong>, look for the <strong>Install FitMaster</strong> icon on the right side of the address bar.
                    </li>
                    <li>
                      Or click the browser menu (<strong>⋮</strong>) → <strong>Cast, save, and share</strong> → <strong>Install FitMaster</strong>.
                    </li>
                  </ol>
                )}
              </div>
            </>
          )}

          <div className="flex justify-end">
            <button type="button" onClick={onClose} className="btn-secondary text-xs">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
