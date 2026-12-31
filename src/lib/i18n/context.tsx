"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getDirection, MESSAGES, UI_LANGUAGE_COOKIE, type Messages, type UiLanguage } from "./index";

interface I18n {
  lang: UiLanguage;
  t: Messages;
  setLang: (lang: UiLanguage) => void;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({
  initial,
  children,
}: {
  initial: UiLanguage;
  children: React.ReactNode;
}) {
  const [lang, setLang] = useState(initial);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = getDirection(lang);
  }, [lang]);

  const value = useMemo<I18n>(
    () => ({
      lang,
      t: MESSAGES[lang],
      setLang: (next) => {
        document.cookie = `${UI_LANGUAGE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        // /ar and /en are always in their own language. "/" follows the choice, also after a reload.
        if (/^\/(ar|en)$/.test(window.location.pathname)) window.history.replaceState(window.history.state, "", "/");
        setLang(next);
      },
    }),
    [lang]
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n needs an I18nProvider.");
  return value;
}

export const useT = () => useI18n().t;
