"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { FolderGit2 } from "lucide-react";
import { SectionHeading } from "./SectionHeading";
import { useT } from "../LocaleProvider";
import { useAboutData } from "./useAboutData";

/** 프로젝트 — 왼쪽에 기간·그림·링크, 오른쪽에 한 일을 적는다. */
export default function ProjectsSection() {
  const t = useT();
  const { projects } = useAboutData();
  return (
    <section id="projects" className="scroll-mt-10" style={{ "--hue": 200 } as CSSProperties}>
      <SectionHeading icon={<FolderGit2 className="h-5 w-5" />}>{t("about.projects")}</SectionHeading>
      <div className="border-b">
        {projects.map((p) => {
          const [intro, ...work] = p.highlights;
          return (
            <article key={p.name} className="project">
              <div className="project__side">
                {p.meta?.split(" · ").map((line) => <p key={line}>{line}</p>)}
                {p.image ? (
                  <div className="project__image">
                    <Image
                      src={p.image}
                      alt={t("about.projectPreviewAlt", { name: p.name })}
                      fill
                      sizes="(max-width: 768px) 100vw, 208px"
                      className="object-cover"
                    />
                  </div>
                ) : null}
              </div>

              <div className="min-w-0 [word-break:keep-all]">
                <h3 className="text-xl font-bold tracking-tight">{p.name}</h3>
                <p className="mt-2 leading-7">{intro}</p>

                {p.metrics ? (
                  <dl className="project__metrics">
                    {p.metrics.map((m) => (
                      <div key={m.label}>
                        <dt>{m.label}</dt>
                        <dd>
                          {m.before ? `${m.before} → ` : null}
                          <strong className="hue-text">{m.after}</strong>
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}

                <ul className="project__work">
                  {work.map((line) => <li key={line}>{line}</li>)}
                </ul>

                {p.tech?.length ? <p className="mt-4 text-sm text-muted-foreground">{p.tech.join(", ")}</p> : null}

                {p.links?.length ? (
                  <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    {p.links.map((l) => {
                      const external = /^https?:\/\//.test(l.href);
                      return (
                        <a
                          key={l.href}
                          href={l.href}
                          target={external ? "_blank" : undefined}
                          rel={external ? "noreferrer" : undefined}
                          className="hue-text underline decoration-current/40 underline-offset-4 hover:decoration-current"
                        >
                          {l.label}
                        </a>
                      );
                    })}
                  </p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
