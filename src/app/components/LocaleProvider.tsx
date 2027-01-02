"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, formatMessage, messages, type Locale, type MessageId } from "@/lib/i18n";
import { englishLoader, type English } from "./english-loader";

type LocaleContextValue = {
  locale: Locale;
  /** 영어 문구. 받기 전에는 null이고, 그동안 locale은 "ko"다. */
  english: English | null;
  /** 바꿀 언어의 문구를 받아 둔다. 끝난 뒤의 setLocale은 바로 반영된다. 실패하면 false. */
  prepare: (locale: Locale) => Promise<boolean>;
  setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  english: null,
  prepare: async () => false,
  setLocale: () => {},
});

const savedLocale = () => document.cookie.match(/(?:^|;\s*)locale=(ko|en)/)?.[1] as Locale | undefined;

// 저장된 언어가 영어면 하이드레이션을 기다리지 않고 받기 시작한다
if (typeof document !== "undefined" && savedLocale() === "en") void englishLoader.warm();

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const [english, setEnglish] = useState<English | null>(null);

  const prepare = useCallback(
    async (next: Locale) => {
      if (next === "ko" || english) return true;
      try {
        const loaded = await englishLoader.load();
        setEnglish(loaded);
        return true;
      } catch {
        return false;
      }
    },
    [english],
  );

  // SSG HTML은 기본 언어로 나가므로, 저장된 언어는 마운트 후 반영한다(하이드레이션 불일치 방지)
  useEffect(() => {
    if (savedLocale() !== "en") return;
    let cancelled = false;
    englishLoader
      .load()
      .then((loaded) => {
        if (cancelled) return;
        setEnglish(loaded);
        setLocaleState("en");
      })
      // 못 받으면 한국어로 둔다. 언어 버튼을 누르면 다시 받는다.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  return <LocaleContext.Provider value={{ locale, english, prepare, setLocale }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

/** 현재 언어의 메시지 조회 함수 — t("post.readingTime", { n: 5 }) */
export function useT() {
  const { locale, english } = useLocale();
  return useCallback(
    (id: MessageId, params?: Record<string, string | number>) =>
      formatMessage((locale === "en" && english ? english.messages : messages.ko)[id], params),
    [locale, english],
  );
}
