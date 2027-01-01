import Link from "next/link";
import type { ReactNode } from "react";
import { Rss } from "lucide-react";
import IconGithub from "./icon/IconGithub";
import { siteConfig, footerLinks } from "@/lib/site";
import Tr from "./Tr";

/** 소셜 링크 — 새 항목은 여기에 한 줄 추가 (아이콘 JSX 포함) */
type Social = { label: string; href: string; external?: boolean; icon: ReactNode };

const socials: Social[] = [
  {
    label: "GitHub",
    href: siteConfig.githubUrl,
    external: true,
    icon: <IconGithub width={18} height={18} />,
  },
  {
    label: "RSS",
    href: "/feed.xml",
    icon: <Rss className="h-[18px] w-[18px]" />,
  },
];

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer mt-20 border-t">
      {/* 헤더와 같은 컨테이너(max-w-6xl + 반응형 패딩)를 써서 왼쪽 시작선을 맞춘다 */}
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-ring"
            >
              {siteConfig.name}
            </Link>
            <p className="text-sm text-muted-foreground">
              <Tr id="site.description" />
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {/* 사이트 언어 전환을 따르도록 aria-label 대신 번역되는 숨김 제목을 쓴다 */}
            <span id="footer-nav-label" className="sr-only"><Tr id="footer.explore" /></span>
            <nav aria-labelledby="footer-nav-label" className="flex flex-wrap items-center gap-x-5 text-sm">
              {footerLinks.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="inline-flex min-h-11 items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {l.messageId ? <Tr id={l.messageId} /> : l.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-1">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  {...(s.external
                    ? { target: "_blank", rel: "noreferrer" }
                    : {})}
                  className="grid size-11 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          © {year} {siteConfig.author} · Built with Next.js
        </p>
      </div>
    </footer>
  );
}
