import React, { useState } from 'react';
import { Download, ExternalLink, Monitor, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onInstalled?: () => void;
  variant?: 'default' | 'banner';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onInstalled,
  variant = 'default',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Automatically hide once running in standalone app mode
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted && onInstalled) {
        onInstalled();
      }
      return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'banner'
      ? 'inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F2447] hover:bg-[#16325C] rounded-md transition-colors whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0F2447] bg-[#E5C16C]/25 hover:bg-[#E5C16C]/40 border border-[#B48A3E]/50 rounded-md transition-colors whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        <Download className="w-4 h-4 shrink-0" />
        <span>{isInstallable ? 'دابەزاندن لەسەر شاشە' : 'دابەزاندن وەک ئەپ'}</span>
      </button>

      {showGuide && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden text-right"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <h3 className="font-formal text-base font-bold text-[#0F2447]">
                دابەزاندنی بەرنامە لەسەر شاشەی مۆبایل و کۆمپیوتەر
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-500 hover:text-slate-800 rounded"
                aria-label="داخستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-slate-700 leading-relaxed max-h-[75vh] overflow-y-auto">
              {/* If currently inside an iframe preview, show direct open-in-tab button first */}
              {isInIframe && (
                <div className="p-4 rounded-md border border-[#B48A3E] bg-[#FFFBF2] space-y-3">
                  <div className="text-xs font-bold text-[#0F2447]">
                    هەنگاوی یەکەم: کردنەوە لە پەنجەرەی سەربەخۆ
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    ئێستا بەرنامەکە لەناو چوارچێوەی پێشبینین (Preview) کراوەتەوە. وێبگەڕەکان تەنها کاتێک ڕێگە بە دابەزاندنی ئەپ لەسەر شاشە دەدەن کە بەرنامەکە لە پەنجەرەیەکی سەربەخۆدا بکرێتەوە.
                  </p>
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 text-xs font-semibold text-white bg-[#0F2447] hover:bg-[#16325C] rounded-md transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" />
                    <span>کردنەوە لە پەنجەرەی سەربەخۆ بۆ دابەزاندن</span>
                  </a>
                </div>
              )}

              {/* Android Chrome Guide */}
              <div
                className={`p-3.5 rounded-md border ${
                  isAndroid && !isInIframe
                    ? 'border-[#0F2447] bg-slate-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-[#0F2447] text-xs mb-1.5">
                  <Smartphone className="w-4 h-4 text-[#B48A3E]" />
                  <span>لەسەر مۆبایلی ئەندرۆید (Chrome)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700">
                  <li>
                    دوای کردنەوە لە Chrome، کلیک لە دوگمەی{' '}
                    <strong className="text-slate-900">دابەزاندن لەسەر شاشە</strong> بکە، یان مینیوی سێ خاڵەکە (
                    <strong className="text-slate-900">⋮</strong>) بکەرەوە.
                  </li>
                  <li>
                    بژاردەی <strong className="text-slate-900">Install app</strong> یان{' '}
                    <strong className="text-slate-900">Add to Home screen</strong> هەڵبژێرە و کلیک لە{' '}
                    <strong className="text-slate-900">Install</strong> بکە.
                  </li>
                </ol>
              </div>

              {/* iPhone / iPad Safari Guide */}
              <div
                className={`p-3.5 rounded-md border ${
                  isIOS && !isInIframe
                    ? 'border-[#0F2447] bg-slate-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-[#0F2447] text-xs mb-1.5">
                  <Share className="w-4 h-4 text-[#B48A3E]" />
                  <span>لەسەر ئایفۆن و ئایپاد (Safari)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700">
                  <li>
                    لە خوارەوەی وێبگەڕی Safari کلیک لە دوگمەی{' '}
                    <strong className="text-slate-900">هاوبەشکردن (Share)</strong> بکە.
                  </li>
                  <li>
                    بڕۆ خوارەوە و کلیک لە{' '}
                    <strong className="text-slate-900">Add to Home Screen</strong> بکە.
                  </li>
                  <li>
                    کلیک لە <strong className="text-slate-900">Add</strong> بکە تا ئەپەکە بێتە سەر شاشە.
                  </li>
                </ol>
              </div>

              {/* Desktop Chrome / Edge Guide */}
              <div
                className={`p-3.5 rounded-md border ${
                  !isIOS && !isAndroid && !isInIframe
                    ? 'border-[#0F2447] bg-slate-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-[#0F2447] text-xs mb-1.5">
                  <Monitor className="w-4 h-4 text-[#B48A3E]" />
                  <span>لەسەر کۆمپیوتەر (Windows / Mac — Chrome یان Edge)</span>
                </div>
                <p className="text-xs text-slate-700">
                  لە ناو شریتی ناونیشان (Address bar) کلیک لە ئایکۆنی{' '}
                  <strong className="text-slate-900">Install (دابەزاندن)</strong> بکە، یان کلیک لە مینیوی سێ خاڵەکە ←{' '}
                  <strong className="text-slate-900">Save and share / Apps</strong> ←{' '}
                  <strong className="text-slate-900">Install page as app</strong>.
                </p>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-1.5 text-xs font-medium text-white bg-[#0F2447] hover:bg-[#16325C] rounded"
              >
                تێگەیشتم
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
