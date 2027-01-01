"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { siteConfig } from "@/lib/site";
import { useT } from "../LocaleProvider";

/** 소개 끝: 언덕에 앉아 멀리 있는 블랙홀을 바라보는 사람. 글은 서버에서 그리고 캔버스는 장식이다. */
export default function AboutEnd() {
  const t = useT();
  const sectionRef = useRef<HTMLElement>(null);
  const farRef = useRef<HTMLDivElement>(null);
  const watcherRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let stop: (() => void) | undefined;
    // 첫 로드에는 아무것도 하지 않고, 가까워지면 코드를 받아 그린다
    const approach = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        approach.disconnect();
        import("./story/start-end")
          .then(({ startEnd }) => {
            if (!cancelled) stop = startEnd(farRef.current!, watcherRef.current!, textRef.current!);
          })
          .catch(() => {});
      },
      { rootMargin: "120% 0px" },
    );
    approach.observe(sectionRef.current!);
    return () => {
      cancelled = true;
      approach.disconnect();
      stop?.();
    };
  }, []);

  return (
    <section ref={sectionRef} className="about-end" aria-labelledby="about-end-title">
      <div ref={farRef} className="about-end__layer" aria-hidden />
      <div ref={watcherRef} className="about-end__layer" role="img" aria-label={t("about.end.watcherAlt")} />
      <div ref={textRef} className="about-end__text">
        <h2 id="about-end-title">{t("about.end.title")}</h2>
        <p>{t("about.end.body")}</p>
        <p className="about-end__links">
          <Link href="/blog">{t("footer.blog")}</Link>
          <a href={siteConfig.githubUrl} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </p>
      </div>
    </section>
  );
}
