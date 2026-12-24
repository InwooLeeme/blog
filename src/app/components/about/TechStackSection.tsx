"use client";

import { Code2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { techStack } from "@/lib/about";
import { SectionHeading } from "./SectionHeading";
import { useT } from "../LocaleProvider";
import { useAboutData } from "./useAboutData";

/**
 * 기술 스택 — 분류마다 한 줄. 숙련도는 색 배지 대신 글자 굵기와 색으로만 구분한다.
 * 주력: 굵게, 실전 사용: 기본, 탐색: 흐리게.
 */
export default function TechStackSection() {
  const t = useT();
  const { techLevelLabels } = useAboutData();

  return (
    <section id="tech-stack" className="scroll-mt-10">
      <SectionHeading icon={<Code2 className="h-5 w-5" />}>{t("about.techStack")}</SectionHeading>
      <p className="mb-4 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">{techLevelLabels.main}</span>
        {" · "}
        <span className="text-foreground">{techLevelLabels.used}</span>
        {" · "}
        <span>{techLevelLabels.learning}</span>
      </p>
      <dl className="divide-y border-y text-sm">
        {techStack.map((group) => (
          <div key={group.category} className="grid gap-1 py-3 sm:grid-cols-[8rem_1fr] sm:gap-4">
            <dt className="text-muted-foreground">{group.category}</dt>
            <dd className="leading-7">
              {group.items.map((item, index) => (
                <span key={item.name}>
                  {index > 0 && <span aria-hidden className="text-muted-foreground">, </span>}
                  <span
                    className={cn(
                      item.level === "main" && "font-semibold",
                      item.level === "learning" && "text-muted-foreground",
                    )}
                  >
                    {item.name}
                  </span>
                  {/* 화면에는 굵기로만 보이므로 스크린 리더에는 숙련도를 읽어 준다 */}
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
