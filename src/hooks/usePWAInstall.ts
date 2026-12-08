import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let earlyDeferredPrompt: BeforeInstallPromptEvent | null = null;
let earlyAppInstalled = false;
const promptSubscribers = new Set<(ev: BeforeInstallPromptEvent | null) => void>();
const installedSubscribers = new Set<(installed: boolean) => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    earlyDeferredPrompt = e as BeforeInstallPromptEvent;
    promptSubscribers.forEach((cb) => cb(earlyDeferredPrompt));
  });

  window.addEventListener('appinstalled', () => {
    earlyAppInstalled = true;
    earlyDeferredPrompt = null;
    promptSubscribers.forEach((cb) => cb(null));
    installedSubscribers.forEach((cb) => cb(true));
  });
}

function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const displayModes = [
    '(display-mode: standalone)',
    '(display-mode: minimal-ui)',
    '(display-mode: fullscreen)',
    '(display-mode: window-controls-overlay)',
  ];
  const matchesDisplayMode = displayModes.some((q) => window.matchMedia(q).matches);
  const iosStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  const androidTwa =
    typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
  return matchesDisplayMode || iosStandalone || androidTwa || earlyAppInstalled;
}

export type InstallResult = 'accepted' | 'dismissed' | 'unavailable';

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => earlyDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandaloneMode());
  const [isIOS, setIsIOS] = useState(false);
  const [isMacSafari, setIsMacSafari] = useState(false);
  const [isFirefox, setIsFirefox] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);

  useEffect(() => {
    setIsInstalled(detectStandaloneMode());

    const ua = window.navigator.userAgent.toLowerCase();
    const isIOSDevice =
      /iphone|ipad|ipod/.test(ua) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
    setIsIOS(isIOSDevice);

    const isMacSafariBrowser =
      !isIOSDevice &&
      /macintosh|mac os x/.test(ua) &&
      /safari/.test(ua) &&
      !/chrome|crios|fxios|edg|opr|brave/.test(ua);
    setIsMacSafari(isMacSafariBrowser);

    setIsFirefox(/firefox|fxios/.test(ua));

    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const onPromptChange = (ev: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(ev);
    };
    const onInstalledChange = (installed: boolean) => {
      if (installed) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    promptSubscribers.add(onPromptChange);
    installedSubscribers.add(onInstalledChange);

    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const handleMediaChange = () => {
      if (detectStandaloneMode()) {
        setIsInstalled(true);
      }
    };
    standaloneQuery.addEventListener('change', handleMediaChange);

    return () => {
      promptSubscribers.delete(onPromptChange);
      installedSubscribers.delete(onInstalledChange);
      standaloneQuery.removeEventListener('change', handleMediaChange);
    };
  }, []);

  const install = async (): Promise<InstallResult> => {
    const promptEvent = deferredPrompt || earlyDeferredPrompt;
    if (!promptEvent) return 'unavailable';

    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      earlyDeferredPrompt = null;
      setDeferredPrompt(null);
      if (outcome === 'accepted') {
        earlyAppInstalled = true;
        setIsInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      earlyDeferredPrompt = null;
      setDeferredPrompt(null);
      return 'unavailable';
    }
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isMacSafari,
    isFirefox,
    isInIframe,
    install,
  };
}
