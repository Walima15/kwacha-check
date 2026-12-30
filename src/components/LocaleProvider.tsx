"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_LOCALE,
  LOCALE_KEY,
  isDraftLocale,
  resolveLocale,
  translate,
  type Locale,
  type MessageKey,
} from "@/lib/i18n";

const LocaleContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  draft: boolean;
}>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (key, vars) => translate(DEFAULT_LOCALE, key, vars),
  draft: false,
});

export const useI18n = () => useContext(LocaleContext);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const saved = resolveLocale(window.localStorage.getItem(LOCALE_KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate persisted language
    if (saved !== DEFAULT_LOCALE) setLocaleState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === "bem" ? "bem" : locale === "nya" ? "ny" : "en";
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_KEY, next);
    } catch {
      /* private mode */
    }
  }, []);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t: (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars),
      draft: isDraftLocale(locale),
    }),
    [locale, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
