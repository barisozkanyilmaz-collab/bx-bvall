import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PWAState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
}

const listeners = new Set<(state: PWAState) => void>();
let initialized = false;
let currentState: PWAState = {
  deferredPrompt: null,
  isInstalled: false,
  isIOS: false,
  isAndroid: false,
};

function notify() {
  for (const listener of listeners) {
    listener({ ...currentState });
  }
}

function initListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone ===
      true;

  const ua = window.navigator.userAgent.toLowerCase();
  const isIOSDevice =
    /iphone|ipad|ipod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroidDevice = /android/.test(ua);

  currentState = {
    ...currentState,
    isInstalled: isStandalone,
    isIOS: isIOSDevice,
    isAndroid: isAndroidDevice,
  };

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    currentState = {
      ...currentState,
      deferredPrompt: e as BeforeInstallPromptEvent,
    };
    notify();
  });

  window.addEventListener('appinstalled', () => {
    currentState = {
      ...currentState,
      isInstalled: true,
      deferredPrompt: null,
    };
    notify();
  });
}

export function usePWAInstall() {
  initListeners();
  const [state, setState] = useState<PWAState>(() => ({ ...currentState }));

  useEffect(() => {
    listeners.add(setState);
    setState({ ...currentState });
    return () => {
      listeners.delete(setState);
    };
  }, []);

  const install = useCallback(async () => {
    const promptEvent = currentState.deferredPrompt;
    if (!promptEvent) return false;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      currentState = {
        ...currentState,
        deferredPrompt: null,
        isInstalled: outcome === 'accepted' ? true : currentState.isInstalled,
      };
      notify();
      return outcome === 'accepted';
    } catch {
      return false;
    }
  }, []);

  return {
    isInstallable: !!state.deferredPrompt,
    isInstalled: state.isInstalled,
    isIOS: state.isIOS,
    isAndroid: state.isAndroid,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
