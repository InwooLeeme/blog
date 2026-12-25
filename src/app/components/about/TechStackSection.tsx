"use client";

import type { CSSProperties } from "react";
import { Code2 } from "lucide-react";
import { techStack, type TechLevel } from "@/lib/about";
import { SectionHeading } from "./SectionHeading";
import { useT } from "../LocaleProvider";
import { useAboutData } from "./useAboutData";

const LEVEL_CLASS: Record<TechLevel, string> = {
  main: "font-semibold hue-text",
  used: "",
  learning: "text-muted-foreground",
};

/**
 * 기술 스택 — 분류마다 한 줄. 숙련도는 글자색으로 구분한다.
 */
export default function TechStackSection() {
  const t = useT();
  const { techLevelLabels } = useAboutData();

  return (
    <section id="tech-stack" className="scroll-mt-10" style={{ "--hue": 200 } as CSSProperties}>
      <SectionHeading icon={<Code2 className="h-5 w-5" />}>{t("about.techStack")}</SectionHeading>
      <p className="mb-4 flex gap-4 text-sm" aria-hidden="true">
        {(["main", "used", "learning"] as const).map((level) => (
          <span key={level} className={LEVEL_CLASS[level]}>{techLevelLabels[level]}</span>
        ))}
      </p>
      <dl className="divide-y border-y text-sm">
        {techStack.map((group) => (
          <div key={group.category} className="grid gap-1 py-3 sm:grid-cols-[8rem_1fr] sm:gap-4 sm:items-center">
            <dt className="text-muted-foreground">{group.category}</dt>
            <dd className="flex flex-wrap gap-x-4 gap-y-1">
              {group.items.map((item) => (
                <span key={item.name} className={LEVEL_CLASS[item.level]}>
                  {item.name}
                  {/* 화면에는 색으로만 보이므로 스크린 리더에는 숙련도를 읽어 준다 */}
                  <span className="sr-only"> ({techLevelLabels[item.level]})</span>
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
