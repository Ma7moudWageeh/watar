import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LANG, STORAGE_KEY, normalizeLang, translate } from '../i18n';

const LanguageContext = createContext(null);

function readInitialLang() {
  try {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    return normalizeLang(stored);
  } catch {
    return DEFAULT_LANG;
  }
}

function applyDocumentDirection(lang) {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const isRTL = lang === 'ar';
  document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readInitialLang);

  useEffect(() => {
    applyDocumentDirection(lang);
  }, [lang]);

  const setLang = useCallback((nextLang) => {
    const normalized = normalizeLang(nextLang);
    setLangState(normalized);
    applyDocumentDirection(normalized);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, normalized);
      }
    } catch {
      // ignore storage errors in restricted environments
    }
  }, []);

  const t = useCallback((key, params) => translate(lang, key, params), [lang]);

  const value = useMemo(() => ({
    lang,
    isRTL: lang === 'ar',
    setLang,
    t,
  }), [lang, setLang, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

const FALLBACK_CONTEXT = {
  lang: DEFAULT_LANG,
  isRTL: false,
  setLang: () => {},
  t: (key, params) => translate(DEFAULT_LANG, key, params),
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  return ctx || FALLBACK_CONTEXT;
}

export default LanguageContext;
