"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { englishLoader } from "./english-loader";
import { useLocale, useT } from "./LocaleProvider";
import {
  getNextLocale,
  shouldAnimateLanguageTransition,
} from "./language-transition";

type LanguageViewTransition = {
  finished: Promise<void>;
};

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => LanguageViewTransition;
};

/** 한/영 전환 버튼 — 누르면 반대 언어로 전환 후 쿠키에 저장 */
export default function LanguageToggle() {
  const { locale, prepare, setLocale } = useLocale();
  const t = useT();
  const transitioningRef = React.useRef(false);
  const [isTransitioning, setIsTransitioning] = React.useState(false);

  const loadingRef = React.useRef(false);
  const warm = () => {
    if (locale === "ko") void englishLoader.warm();
  };

  const toggle = React.useCallback(async () => {
    if (transitioningRef.current || loadingRef.current) return;

    const next = getNextLocale(locale);
    // 문구를 받은 뒤에 바꾼다. 못 받으면 지금 언어에 두고, 다시 누르면 다시 받는다.
    loadingRef.current = true;
    const ready = await prepare(next);
    loadingRef.current = false;
    if (!ready) return;

    const doc = document as DocumentWithViewTransition;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (
      !shouldAnimateLanguageTransition({
        supportsViewTransition: Boolean(doc.startViewTransition),
        prefersReducedMotion,
      })
    ) {
      setLocale(next);
      return;
    }

    transitioningRef.current = true;
    setIsTransitioning(true);
    document.documentElement.classList.add("language-transitioning");

    const cleanup = () => {
      document.documentElement.classList.remove("language-transitioning");
      transitioningRef.current = false;
      setIsTransitioning(false);
    };

    try {
      const transition = doc.startViewTransition!(() =>
        flushSync(() => setLocale(next)),
      );
      void transition.finished.catch(() => undefined).finally(cleanup);
    } catch {
      setLocale(next);
      cleanup();
    }
  }, [locale, prepare, setLocale]);

  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative size-11 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-100"
      aria-label={t("header.language")}
      title={t("header.language")}
      disabled={isTransitioning}
      onPointerEnter={warm}
      onFocus={warm}
      onClick={() => void toggle()}
    >
      <Languages className="language-toggle-icon size-5" />
    </Button>
  );
}
