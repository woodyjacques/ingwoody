import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { translations, DEFAULT_LANG, LANGS } from "./translations";

const STORAGE_KEY = "ingwoody.lang";
const I18nContext = createContext(null);

const readStored = () => {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return LANGS.some((l) => l.code === v) ? v : DEFAULT_LANG;
  } catch { return DEFAULT_LANG; }
};

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(readStored);

  const setLang = (code) => {
    if (!translations[code]) return;
    setLangState(code);
    try { localStorage.setItem(STORAGE_KEY, code); } catch { /* sin almacenamiento */ }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = translations[lang].meta.title;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t: translations[lang] }), [lang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);

/** Devuelve el texto en el idioma activo cuando un campo es { es, en, fr }, o el valor tal cual si es una cadena. */
export const pick = (value, lang) =>
  value && typeof value === "object" ? (value[lang] ?? value[DEFAULT_LANG] ?? "") : value;
