/**
 * 사이트 전역 설정 — Header·Footer·메타데이터 등에서 공유.
 */
export const siteConfig = {
  name: "InwooLeeme.dev",
  author: "InwooLeeme",
  description: "알고리즘과 개발 이야기",
  url: process.env.SITE_URL ?? "https://inwooleeme.vercel.app",
  githubUrl: "https://github.com/InwooLeeme",
  solvedacUrl: "https://solved.ac/profile/inwooleeme",
  solvedacCardUrl:
    "https://raw.githubusercontent.com/InwooLeeme/InwooLeeme/main/solvedac-inwooleeme-v1.svg",
  /** 홈 '대표 글'에 이 순서대로 보여 준다 */
  featuredSlugs: ["mcp_assistant", "nasdaq_pattern_chart", "lighthouse_mobile_performance"],
  giscus: {
    repo: "InwooLeeme/blog_comment",
    repoId: "R_kgDOPvLsdQ",
    category: "Announcements",
    categoryId: "DIC_kwDOPvLsdc4CvZeK",
  },
} as const;

import type { MessageId } from "@/lib/i18n";

export type NavLink = { href: string; label: string; messageId?: MessageId };

export function resolveNavLabel(
  link: NavLink,
  translate: (id: MessageId) => string,
): string {
  return link.messageId ? translate(link.messageId) : link.label;
}

/** 헤더 내비게이션 — 처음 온 사람이 고를 곳만 남긴다 */
export const navLinks: NavLink[] = [
  { href: "/blog", label: "블로그", messageId: "footer.blog" },
  { href: "/notes", label: "Notes", messageId: "nav.notes" },
  { href: "/about", label: "About", messageId: "nav.profile" },
];

/** 푸터 — 헤더 메뉴에 부가 페이지(문제 모아보기, 플레이그라운드)를 더한다 */
export const footerLinks: NavLink[] = [
  ...navLinks,
  { href: "/problems", label: "Problems", messageId: "nav.problems" },
  { href: "/playground", label: "Playground", messageId: "nav.playground" },
];


export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + "/");
}
