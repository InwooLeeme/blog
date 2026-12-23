"use client";

import Image from "next/image";
import { FileText } from "lucide-react";
import { siteConfig } from "@/lib/site";
import IconGithub from "../icon/IconGithub";
import { useT } from "../LocaleProvider";

export default function AboutHero() {
  const t = useT();
  return (
    <header className="mb-10 flex flex-col items-center py-12 text-center">
      <Image
        src="/avatar.png"
        alt={t("about.avatarAlt", { author: siteConfig.author })}
        width={112}
        height={112}
        priority
        className="h-28 w-28 rounded-full ring-1 ring-border"
      />
      <h1 className="mt-5 text-3xl font-bold tracking-tight">{siteConfig.author}</h1>
      <p className="mt-2 font-semibold text-accent-brand">{t("about.targetRole")}</p>
      <p className="mt-2 text-lg font-medium text-foreground/80">
        {t("about.heroTitle")}
      </p>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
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
          className="grid h-9 w-9 place-items-center rounded-md border text-muted-foreground transition hover:border-foreground/40 hover:text-foreground"
        >
          <IconGithub width={18} height={18} />
        </a>
        <a
          href={siteConfig.solvedacUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center rounded-md border px-3 text-sm text-muted-foreground transition hover:border-foreground/40 hover:text-foreground"
        >
          solved.ac
        </a>
        <a
          href="#resume"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm text-muted-foreground transition hover:border-foreground/40 hover:text-foreground"
        >
          <FileText className="h-4 w-4" aria-hidden />
          {t("about.resume")}
        </a>
      </div>
    </header>
  );
}
