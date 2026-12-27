import { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const ua = window.navigator.userAgent.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(ua);
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (ios && !standalone) {
      setIsIos(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (dismissed || (!deferredPrompt && !isIos)) return null;

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-sm z-40 rounded-2xl border border-[#16B8A6]/40 bg-[#101827] text-white p-3.5 shadow-xl flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-[#16B8A6]/20 flex items-center justify-center shrink-0">
        <Smartphone className="w-5 h-5 text-[#16B8A6]" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold">Install Twiggy Genie App</p>
        <p className="text-[11px] text-slate-300 truncate">
          {isIos
            ? 'Tap Share → Add to Home Screen on iOS'
            : 'Fast access & offline fallback on your device'}
        </p>
      </div>
      {deferredPrompt && (
        <button
          onClick={handleInstall}
          className="px-3 py-1.5 rounded-lg bg-[#16B8A6] text-[#101827] text-xs font-semibold flex items-center gap-1 shrink-0"
        >
          <Download className="w-3.5 h-3.5" /> Install
        </button>
      )}
      <button
        onClick={() => setDismissed(true)}
        className="text-slate-400 hover:text-white p-1"
        aria-label="Dismiss install prompt"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
