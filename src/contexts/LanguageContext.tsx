import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppLanguage,
  formatDigits,
  getLanguageDir,
  getLanguageHtmlLang,
  LOCALIZED_DEFAULTS,
  LocalizedDefaults,
  localizeBuiltInText,
  TRANSLATIONS,
  TranslationDictionary,
} from '../i18n/translations';

const LANGUAGE_STORAGE_KEY = 'zend_app_language_v1';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  dir: 'rtl' | 'ltr';
  isRtl: boolean;
  t: TranslationDictionary;
  defaults: LocalizedDefaults;
  localizeText: (value: string) => string;
  formatNum: (value: string | number) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function loadStoredLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'ckb';
  try {
    const raw = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (raw === 'ckb' || raw === 'badini' || raw === 'ar' || raw === 'en') {
      return raw;
    }
  } catch {
    // Ignore storage read failures
  }
  return 'ckb';
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(loadStoredLanguage);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write failures
    }
  }, []);

  const dir = getLanguageDir(lang);
  const htmlLang = getLanguageHtmlLang(lang);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = dir;
      document.documentElement.lang = htmlLang;
      document.title = t.meta.appTitle;
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', t.meta.appDescription);
      }
    }
  }, [dir, htmlLang, t.meta.appDescription, t.meta.appTitle]);

  const localizeText = useCallback(
    (value: string) => localizeBuiltInText(value, lang),
    [lang]
  );

  const formatNum = useCallback(
    (value: string | number) => formatDigits(value, lang),
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      dir,
      isRtl: dir === 'rtl',
      t,
      defaults: LOCALIZED_DEFAULTS[lang],
      localizeText,
      formatNum,
    }),
    [dir, formatNum, lang, localizeText, setLang, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
