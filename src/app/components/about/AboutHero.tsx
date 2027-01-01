"use client";

import { useEffect, useRef } from "react";
import { FileText } from "lucide-react";
import { siteConfig } from "@/lib/site";
import { splitEmphasis } from "@/lib/i18n";
import IconGithub from "../icon/IconGithub";
import { useLocale, useT } from "../LocaleProvider";

/** 장면 순서는 lib/constellation.ts의 별자리 순서와 같다 */
const SCENES = ["tree", "balloon", "sheet", "mic", "gear"] as const;

/** 소개 상단: 블랙홀 첫 화면과 별자리 이야기. 글은 모두 서버에서 그리고 캔버스는 장식이다. */
export default function AboutHero() {
  const t = useT();
  const { locale } = useLocale();
  const holeRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const actsRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<{ refresh: () => void; stop: () => void }>(null);

  useEffect(() => {
    let cancelled = false;
    const start = () => {
      import("./story/start-story")
        .then(({ startStory }) => {
          if (cancelled) return;
          storyRef.current = startStory(holeRef.current!, {
            host: skyRef.current!,
            caption: captionRef.current!,
            acts: Array.from(actsRef.current!.querySelectorAll<HTMLElement>("[data-cap]")),
          });
        })
        // 받지 못해도 글은 그대로 읽힌다
        .catch(() => {});
    };
    // 첫 화면의 글과 하이드레이션이 먼저 끝나도록 쉬는 때에 시작한다
    const idle = "requestIdleCallback" in window;
    const handle = idle ? window.requestIdleCallback(start, { timeout: 1000 }) : setTimeout(start, 200);
    return () => {
      cancelled = true;
      if (idle) window.cancelIdleCallback(handle as number);
      else clearTimeout(handle);
      storyRef.current?.stop();
      storyRef.current = null;
    };
  }, []);

  useEffect(() => {
    storyRef.current?.refresh();
  }, [locale]);

  return (
    <div className="about-sky">
      <header className="about-sky__hero">
        <div ref={holeRef} className="about-sky__hole" role="img" aria-label={t("about.story.holeAlt")} />
        <div className="about-sky__who">
          <div>
            <h1>{siteConfig.author}</h1>
            <p className="about-sky__role">{t("about.targetRole")}</p>
          </div>
          <div>
            <p className="about-sky__say">{t("about.story.intro")}</p>
            <div className="about-sky__links">
              <a href="#about-toc" className="about-sky__skip">
                {t("about.story.skip")}
              </a>
              <a href={siteConfig.githubUrl} target="_blank" rel="noreferrer" aria-label="GitHub">
                <IconGithub width={18} height={18} />
              </a>
              <a href={siteConfig.solvedacUrl} target="_blank" rel="noreferrer">
                solved.ac
              </a>
              <a href="#resume">
                <FileText width={16} height={16} aria-hidden />
                {t("about.resume")}
              </a>
            </div>
          </div>
        </div>
      </header>

      <div className="about-sky__story">
        <div className="about-sky__stage" aria-hidden>
          <div ref={skyRef} className="about-sky__field" />
          <p ref={captionRef} className="about-sky__caption">
            {t("about.story.tree.cap")}
          </p>
        </div>
        <div ref={actsRef} className="about-sky__acts">
          {SCENES.map((scene) => {
            const [before, strong, after] = splitEmphasis(t(`about.story.${scene}.body`));
            return (
              <section key={scene} className="about-sky__act" data-cap={t(`about.story.${scene}.cap`)}>
                <p className="about-sky__when">{t(`about.story.${scene}.when`)}</p>
                <h2>{t(`about.story.${scene}.title`)}</h2>
                <p>
                  {before}
                  {strong && <strong>{strong}</strong>}
                  {after}
                </p>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
