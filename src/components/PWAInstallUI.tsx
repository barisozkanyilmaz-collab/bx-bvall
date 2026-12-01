import { useEffect, useState } from 'react';
import {
  Download,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

const IOS_DISMISSED_KEY = 'kinetik_dx_ios_guide_dismissed';
const ANDROID_DISMISSED_KEY = 'kinetik_dx_android_banner_dismissed';

export function PWAInstallHeaderButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Yükle</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-300 bg-slate-800/80 hover:bg-slate-700 border border-amber-500/40 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <PlusSquare className="w-3.5 h-3.5" />
          <span>Ana Ekrana Ekle</span>
        </button>

        {showIOSGuide && (
          <IOSInstallModal onClose={() => setShowIOSGuide(false)} />
        )}
      </>
    );
  }

  return null;
}

function IOSInstallModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
    >
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-xl p-5 sm:p-6 shadow-2xl text-left">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-amber-400 shrink-0" />
            <h3
              id="ios-install-title"
              className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-50"
            >
              iPhone / iPad Ana Ekrana Ekle
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Talimatı kapat"
            className="p-1 text-slate-400 hover:text-slate-100 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed mb-4">
          Kinetik DX&apos;i tam ekran uygulama olarak kurmak ve internet olmadan da oynamak için Safari&apos;de şu adımları izleyin:
        </p>

        <ol className="space-y-3 text-xs text-slate-200 mb-5">
          <li className="flex items-start gap-3">
            <span className="font-mono font-bold text-amber-400 shrink-0">
              1.
            </span>
            <span className="leading-relaxed">
              Safari araç çubuğundaki{' '}
              <span className="inline-flex items-center gap-1 font-semibold text-sky-400">
                <Share className="w-3.5 h-3.5 inline" /> Paylaş
              </span>{' '}
              simgesine dokunun.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-mono font-bold text-amber-400 shrink-0">
              2.
            </span>
            <span className="leading-relaxed">
              Açılan menüyü aşağı kaydırıp{' '}
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                <PlusSquare className="w-3.5 h-3.5 inline" /> Ana Ekrana Ekle
              </span>{' '}
              seçeneğine dokunun.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="font-mono font-bold text-amber-400 shrink-0">
              3.
            </span>
            <span className="leading-relaxed">
              Sağ üst köşedeki <strong className="text-slate-50">Ekle</strong>{' '}
              butonuna basarak kurulumu tamamlayın.
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 px-4 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
        >
          Anladım
        </button>
      </div>
    </div>
  );
}

export function PWAInstallAutoPrompts() {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } =
    usePWAInstall();
  const isOnline = useOnlineStatus();

  const [showIOSAuto, setShowIOSAuto] = useState(false);
  const [showAndroidAuto, setShowAndroidAuto] = useState(false);

  // Automatically display iOS instructions when opened on iPhone/iPad Safari
  useEffect(() => {
    if (isInstalled) {
      setShowIOSAuto(false);
      return;
    }
    if (isIOS) {
      try {
        const dismissed = sessionStorage.getItem(IOS_DISMISSED_KEY) === 'true';
        if (!dismissed) {
          setShowIOSAuto(true);
        }
      } catch {
        setShowIOSAuto(true);
      }
    }
  }, [isIOS, isInstalled]);

  // Automatically display Android install banner as soon as browser allows install
  useEffect(() => {
    if (isInstalled || !isInstallable) {
      setShowAndroidAuto(false);
      return;
    }
    try {
      const dismissed =
        sessionStorage.getItem(ANDROID_DISMISSED_KEY) === 'true';
      if (!dismissed) {
        setShowAndroidAuto(true);
      }
    } catch {
      setShowAndroidAuto(true);
    }
  }, [isInstallable, isInstalled]);

  const dismissIOS = () => {
    setShowIOSAuto(false);
    try {
      sessionStorage.setItem(IOS_DISMISSED_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const dismissAndroid = () => {
    setShowAndroidAuto(false);
    try {
      sessionStorage.setItem(ANDROID_DISMISSED_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const handleAndroidInstall = async () => {
    const accepted = await install();
    if (accepted) {
      setShowAndroidAuto(false);
    }
  };

  return (
    <>
      {/* Automatic iPhone / iPad Safari Install Guide */}
      {showIOSAuto && !isInstalled && (
        <IOSInstallModal onClose={dismissIOS} />
      )}

      {/* Automatic Android / Chromium Install Banner */}
      {showAndroidAuto && !isInstalled && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md bg-slate-900 border border-slate-700 rounded-xl p-4 shadow-2xl"
          role="region"
          aria-label="Uygulama kurulum önerisi"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <img
                src="/pwa-192x192.png"
                alt="Kinetik DX"
                className="w-11 h-11 rounded-lg border border-slate-700 shrink-0"
              />
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-slate-50">
                  Kinetik DX&apos;i Yükle
                </h3>
                <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                  {isAndroid
                    ? 'Android cihazına uygulama olarak kur, tam ekran ve çevrimdışı oyna.'
                    : 'Cihazına uygulama olarak kur, tam ekran ve çevrimdışı oyna.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissAndroid}
              aria-label="Kurulum önerisini kapat"
              className="p-1 text-slate-400 hover:text-slate-100 rounded-md transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={dismissAndroid}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white rounded-lg transition-colors whitespace-nowrap"
            >
              Şimdi Değil
            </button>
            <button
              type="button"
              onClick={() => void handleAndroidInstall()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Hemen Yükle</span>
            </button>
          </div>
        </div>
      )}

      {/* Offline Mode Indicator */}
      {!isOnline && (
        <div
          className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 bg-slate-900 border border-amber-500/50 text-amber-300 px-3 py-2 rounded-lg text-xs font-medium shadow-lg"
          role="status"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Çevrimdışı Mod · Önbellekten çalışıyor</span>
        </div>
      )}
    </>
  );
}
