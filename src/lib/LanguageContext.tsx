import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { type Lang, translations, type TranslationKey } from "~/lib/translations";

function detectBrowserLang(): Lang {
  if (typeof window === "undefined") return "en";
  const stored = localStorage.getItem("castcorp-lang");
  if (stored === "en" || stored === "es") return stored;
  const browser = navigator.language.toLowerCase();
  return browser.startsWith("es") ? "es" : "en";
}

interface LanguageContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    setLangState(detectBrowserLang());
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("castcorp-lang", l);
  };

  const t = (key: TranslationKey): string => {
    return translations[lang][key] ?? key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
