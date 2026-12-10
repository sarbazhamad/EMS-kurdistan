import React, { useState } from 'react';
import { Download, ExternalLink, MonitorSmartphone, Share, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'primary' }) => {
  const { t, dir } = useLanguage();
  const { isInstallable, isInstalled, isIOS, isMacSafari, isFirefox, isInIframe, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'unavailable') {
        setShowGuide(true);
      }
    } else {
      setShowGuide(true);
    }
  };

  const buttonClasses =
    variant === 'primary'
      ? isInstallable
        ? 'inline-flex items-center gap-1.5 sm:gap-2 rounded-lg bg-emerald-600 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-bold text-white shadow-sm ring-1 ring-emerald-300/60 hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        : 'inline-flex items-center gap-1.5 sm:gap-2 rounded-lg bg-purple-700 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-white shadow-sm ring-1 ring-purple-300/40 hover:bg-purple-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : 'inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-indigo-800 hover:bg-indigo-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';
  const desktopLabel = isInstallable ? t.shell.pwa.oneClickInstall : t.shell.pwa.installApp;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={desktopLabel}
        title={desktopLabel}
        className={buttonClasses}
      >
        <Download
          className={`w-4 h-4 shrink-0 ${isInstallable ? 'text-white' : 'text-amber-400'}`}
        />
        <span className="sm:hidden">{t.shell.pwa.installShort}</span>
        <span className="hidden sm:inline">{desktopLabel}</span>
      </button>

      {showGuide && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-amber-300 shrink-0">
                  <MonitorSmartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="pwa-guide-title" className="text-base font-bold text-slate-900">
                    {t.shell.pwa.modalTitle}
                  </h3>
                  <p className="text-xs text-slate-500">{t.shell.pwa.offlineHint}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label={t.shell.pwa.close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm text-slate-700 leading-relaxed">
              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    const result = await install();
                    if (result === 'accepted') {
                      setShowGuide(false);
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  {t.shell.pwa.oneClickInstall}
                </button>
              )}

              {isInIframe && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3.5 space-y-2.5 text-xs text-indigo-950">
                  <p>{t.shell.pwa.iframeNotice}</p>
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t.shell.pwa.openNewTab}
                  </a>
                </div>
              )}

              <p className="text-xs sm:text-sm text-slate-600">{t.shell.pwa.browserHint}</p>

              {isIOS ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
                  <p className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <Share className="h-4 w-4 text-amber-700" />
                    Safari (iPhone / iPad):
                  </p>
                  <ol className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                    <li>
                      {t.shell.pwa.iosStep1Prefix} <strong>{t.shell.pwa.iosStep1Share}</strong>{' '}
                      {t.shell.pwa.iosStep1Suffix}
                    </li>
                    <li>
                      {t.shell.pwa.iosStep2Prefix} <strong>{t.shell.pwa.iosStep2Add}</strong>
                    </li>
                  </ol>
                </div>
              ) : isMacSafari ? (
                <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-4">
                  <p className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <Share className="h-4 w-4 text-sky-700" />
                    {t.shell.pwa.macSafariTitle}
                  </p>
                  <div className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                    <p>{t.shell.pwa.macSafariStep1}</p>
                    <p>{t.shell.pwa.macSafariStep2}</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs sm:text-sm text-slate-700">
                  <p>{t.shell.pwa.desktopStep1}</p>
                  <p>{t.shell.pwa.desktopStep2}</p>
                  <p>{t.shell.pwa.desktopStep3}</p>
                  {isFirefox && (
                    <p className="pt-1 font-medium text-indigo-800">{t.shell.pwa.firefoxHint}</p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                {t.shell.pwa.gotIt}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const BANNER_DISMISSED_KEY = 'zend_pwa_banner_dismissed_v1';

export const PWAInstallBanner: React.FC<{ visible?: boolean }> = ({ visible = true }) => {
  const { t, dir } = useLanguage();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return sessionStorage.getItem(BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [iconFailed, setIconFailed] = useState(false);

  if (!visible || isInstalled || !isInstallable || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage failures
    }
  };

  return (
    <div
      dir={dir}
      className="no-print fixed bottom-4 end-4 z-40 w-[calc(100%-2rem)] max-w-sm rounded-xl border border-indigo-200/80 bg-white/95 p-3.5 shadow-xl backdrop-blur-sm"
    >
      <div className="flex items-start gap-3">
        {!iconFailed ? (
          <img
            src="/app-icon.png"
            alt={t.shell.iconAlt}
            onError={() => setIconFailed(true)}
            className="h-11 w-11 rounded-xl object-contain shrink-0 bg-slate-900 p-0.5"
          />
        ) : (
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-amber-300 font-bold text-sm shrink-0">
            {t.shell.brandFallbackLetter}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
              {t.shell.brandTitle}
            </p>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={t.shell.pwa.close}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-0.5 text-[11px] sm:text-xs text-slate-600 leading-snug">
            {t.shell.pwa.bannerReadyDesc}
          </p>
          <div className="mt-2.5">
            <button
              type="button"
              onClick={install}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              {t.shell.pwa.oneClickInstall}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
