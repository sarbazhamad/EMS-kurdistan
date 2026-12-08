import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../contexts/LanguageContext';

interface WelcomeSplashProps {
  onComplete: () => void;
}

export const WelcomeSplash: React.FC<WelcomeSplashProps> = ({ onComplete }) => {
  const { dir, isRtl, t } = useLanguage();
  const [visible, setVisible] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setVisible(false);
    }, 1800);

    const doneTimer = setTimeout(() => {
      onComplete();
    }, 2150);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0f1e38] px-6 text-center text-white select-none"
          dir={dir}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center max-w-lg"
          >
            <div className="mb-6 h-28 w-28 sm:h-32 sm:w-32 overflow-hidden rounded-3xl drop-shadow-2xl">
              {!imgFailed ? (
                <img
                  src="/app-icon.png"
                  alt={t.shell.iconAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-3xl border-2 border-amber-400/60 bg-[#0f1e38] text-amber-400 font-bold text-2xl">
                  {t.shell.brandFallbackLetter}
                </div>
              )}
            </div>

            <h1 className="font-naskh text-xl sm:text-2xl font-bold leading-relaxed text-white text-balance">
              {t.shell.brandTitle}
            </h1>

            <p className="mt-3 text-xs sm:text-sm text-amber-300/90 font-medium">
              {t.shell.splash.subtitle}
            </p>

            {/* Clean progress bar matching 2-second splash */}
            <div className="mt-7 h-1 w-48 overflow-hidden rounded-full bg-white/15">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.75, ease: 'easeInOut' }}
                style={{ transformOrigin: isRtl ? 'right' : 'left' }}
                className="h-full w-full bg-amber-400"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
