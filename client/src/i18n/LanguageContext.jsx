import { createContext, useContext, useEffect, useState } from 'react';
import en from './locales/en.js';

const LANG_KEY = 'sb_lang';
const SUPPORTED_LANGS = new Set(['en', 'kn', 'hi']);

const LOADERS = {
  kn: () => import('./locales/kn.js').then((m) => m.default),
  hi: () => import('./locales/hi.js').then((m) => m.default),
};

const CAT_KEY_MAP = {
  plumbing: 'plumbing',
  electrical: 'electrical',
  carpentry: 'carpentry',
  painting: 'painting',
  'ac-repair': 'acRepair',
  ac_repair: 'acRepair',
  'ac install and repair': 'acRepair',
  'home-cleaning': 'homeCleaning',
  home_cleaning: 'homeCleaning',
  'home cleaning': 'homeCleaning',
  'appliance-repair': 'applianceRepair',
  appliance_repair: 'applianceRepair',
  'appliance repair': 'applianceRepair',
  all: 'moreServices',
  'more-services': 'moreServices',
  'more services': 'moreServices',
};

const LanguageContext = createContext({ lang: 'en', setLang: () => {}, t: (k) => k, tCat: (s, f) => f || s });

export function LanguageProvider({ children }) {
  const [dicts, setDicts] = useState({ en });
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved && SUPPORTED_LANGS.has(saved) ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang !== 'en' && !dicts[lang] && LOADERS[lang]) {
      let active = true;
      LOADERS[lang]().then((loaded) => {
        if (active) setDicts((prev) => ({ ...prev, [lang]: loaded }));
      }).catch(() => {});
      return () => { active = false; };
    }
    return undefined;
  }, [lang, dicts]);

  const setLang = (next) => {
    if (!SUPPORTED_LANGS.has(next)) return;
    setLangState(next);
    try { localStorage.setItem(LANG_KEY, next); } catch {}
  };

  const t = (key) => dicts[lang]?.[key] ?? dicts.en[key] ?? key;
  const tCat = (slugOrName, fallback) => {
    const key = CAT_KEY_MAP[String(slugOrName || '').toLowerCase()];
    return key ? t(key) : (fallback || slugOrName);
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, tCat }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLang = () => useContext(LanguageContext);
