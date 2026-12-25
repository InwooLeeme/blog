"use client";

import Image from "next/image";
import { FileText } from "lucide-react";
import { siteConfig } from "@/lib/site";
import { renderSeriesSvg } from "@/lib/post-cover";
import IconGithub from "../icon/IconGithub";
import { useT } from "../LocaleProvider";

const SKY = { __html: renderSeriesSvg(siteConfig.author, 8, 230) };
const BUTTON =
  "inline-flex h-9 items-center gap-1.5 rounded-md border border-white/25 px-3 text-sm transition hover:border-white/60 hover:bg-white/10";

export default function AboutHero() {
  const t = useT();
  return (
    <header className="post-cover about-hero mb-10">
      <div className="about-hero__sky" dangerouslySetInnerHTML={SKY} />
      <div className="about-hero__text">
      <Image
        src="/avatar.png"
        alt={t("about.avatarAlt", { author: siteConfig.author })}
        width={88}
        height={88}
        priority
        className="h-22 w-22 rounded-full ring-1 ring-white/30"
      />
      <h1 className="mt-5 text-3xl font-bold sm:text-4xl tracking-tight">{siteConfig.author}</h1>
      <p className="mt-2 font-semibold about-hero__role">{t("about.targetRole")}</p>
      <p className="mt-2 text-lg font-medium">
        {t("about.heroTitle")}
      </p>
      <p className="mt-3 max-w-xl text-sm leading-relaxed opacity-85 [word-break:keep-all]">
        {t("about.heroLine1")}
        <br/>
        {t("about.heroLine2")}
      </p>
      <div className="mt-5 flex items-center gap-2">
        <a
          href={siteConfig.githubUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="GitHub"
          className={BUTTON}
        >
          <IconGithub width={18} height={18} />
        </a>
        <a
          href={siteConfig.solvedacUrl}
          target="_blank"
          rel="noreferrer"
          className={BUTTON}
        >
          solved.ac
        </a>
        <a
          href="#resume"
          className={BUTTON}
        >
          <FileText className="h-4 w-4" aria-hidden />
          {t("about.resume")}
        </a>
      </div>
      </div>
    </header>
  );
}
