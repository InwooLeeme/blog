"use client";

import type { ReactNode } from "react";
import { Trophy, Medal, PenTool, BadgeCheck, GraduationCap } from "lucide-react";
import { siteConfig } from "@/lib/site";
import Reveal from "../Reveal";
import AboutSummary from "./AboutSummary";
import AboutHero from "./AboutHero";
import AnimatedTimeline, { type TimelineItem } from "./AnimatedTimeline";
import ProjectsSection from "./ProjectsSection";
import TechStackSection from "./TechStackSection";
import TocSpy from "./TocSpy";
import { SectionHeading } from "./SectionHeading";
import { ChatbotLauncher } from "../ChatbotLauncher";
import WorkingStyleSection from "./WorkingStyleSection";
import ResumeSection from "./ResumeSection";
import { useT } from "../LocaleProvider";
import { useAboutData } from "./useAboutData";

/** 학력·수상·대회·출제·자격증 공용 — Reveal로 감싸지 않음(AnimatedTimeline이 자체 스크롤 등장 애니메이션을 가짐) */
function TimelineSection({
  id,
  label,
  icon,
  items,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  items: TimelineItem[];
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <SectionHeading icon={icon}>{label}</SectionHeading>
      <AnimatedTimeline items={items} />
    </section>
  );
}

/** About 본문 — 언어 컨텍스트를 읽어 ko/en 데이터 번들과 섹션 라벨을 전환 */
export default function AboutPageContent() {
  const t = useT();
  const { education, awards, competitions, contestWorks, certifications } = useAboutData();

  const sections = [
    { id: "tech-stack", label: t("about.techStack") },
    { id: "education", label: t("about.education") },
    { id: "awards", label: t("about.awards") },
    { id: "competitions", label: t("about.competitions") },
    { id: "contest-works", label: t("about.contestWorks") },
    { id: "projects", label: t("about.projects") },
    { id: "working-style", label: t("about.workingStyle") },
    { id: "certifications", label: t("about.certifications") },
    { id: "resume", label: t("about.resume") },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <TocSpy sections={sections} />
      <AboutHero />
      <Reveal>
        <AboutSummary />
      </Reveal>

      {/* 목차 */}
      <nav id="about-toc" className="mb-12 rounded-lg border bg-muted/30 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t("about.toc")}
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="text-foreground/80 transition hover:text-foreground hover:underline underline-offset-4"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-14">
        {/* 1. 기술 스택 — 자체 스크롤 등장 애니메이션을 가짐 */}
        <TechStackSection />

        {/* 2. 학력·활동 */}
        <TimelineSection
          id="education"
          label={t("about.education")}
          icon={<GraduationCap className="h-5 w-5" />}
          items={education.map((e) => ({
            date: e.date,
            title: e.title,
            detail: e.detail,
            link: e.link,
          }))}
        />

        {/* 3. 수상 이력 */}
        <TimelineSection
          id="awards"
          label={t("about.awards")}
          icon={<Trophy className="h-5 w-5" />}
          items={awards.map((a) => ({
            date: a.date,
            title: a.title,
            detail: a.detail,
            link: a.link,
          }))}
        />

        {/* solved.ac 프로필 카드 — 클릭 시 프로필로 이동, 티어 변동 시 자동 갱신.
            첫 화면에 두면 이 카드 이미지가 LCP가 되어 대회 이력 바로 앞으로 옮겼다. */}
        <Reveal>
          <div className="flex justify-center">
            <a
              href={siteConfig.solvedacUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={t("about.solvedacAria")}
              className="block w-full max-w-lg transition-transform duration-300 hover:scale-[1.015]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- 외부에서 갱신되는 SVG 배지를 라우트가 그대로 내려주므로 next/image 최적화 대상이 아님 */}
              <img
                src="/solvedac-card.svg"
                alt={`${siteConfig.author} solved.ac profile card`}
                width={626}
                height={422}
                loading="lazy"
                fetchPriority="low"
                className="h-auto w-full"
              />
            </a>
          </div>
        </Reveal>

        {/* 4. 대회 참가 이력 */}
        <TimelineSection
          id="competitions"
          label={t("about.competitions")}
          icon={<Medal className="h-5 w-5" />}
          items={competitions.map((c) => ({
            date: c.date,
            title: c.name,
            detail: c.result,
            link: c.link,
          }))}
        />

        {/* 5. 알고리즘 대회 출제 및 운영 */}
        <TimelineSection
          id="contest-works"
          label={t("about.contestWorks")}
          icon={<PenTool className="h-5 w-5" />}
          items={contestWorks.map((c) => ({
            date: c.date,
            title: c.title,
            detail: c.detail,
            link: c.link,
          }))}
        />

        {/* 6. 프로젝트 */}
        <ProjectsSection />

        {/* 7. 작업 방식 */}
        <Reveal>
          <WorkingStyleSection />
        </Reveal>

        {/* 8. 자격증 */}
        <TimelineSection
          id="certifications"
          label={t("about.certifications")}
          icon={<BadgeCheck className="h-5 w-5" />}
          items={certifications.map((c) => ({
            date: c.date,
            title: c.name,
            detail: [c.nameEn, c.issuer].filter(Boolean).join(" · "),
            link: c.link,
          }))}
        />

        {/* 9. 이력서 PDF */}
        <Reveal>
          <ResumeSection />
        </Reveal>
      </div>

      <ChatbotLauncher host="https://portfolio-chatbot-six-theta.vercel.app" />
    </div>
  );
}
