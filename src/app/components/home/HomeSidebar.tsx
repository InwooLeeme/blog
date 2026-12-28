import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { getAllSeries, type PostItem } from "@/lib/posts";
import { siteConfig } from "@/lib/site";
import Tr from "../Tr";
import IconGithub from "../icon/IconGithub";

const linkClass =
  "flex min-h-9 items-center gap-2 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Category({ href, label, count, series }: { href: string; label: ReactNode; count: number; series?: string }) {
  return (
    <li className="shrink-0" data-series={series}>
      <Link
        href={href}
        className="flex min-h-10 items-center justify-between gap-3 whitespace-nowrap rounded-full border px-3 text-sm transition-colors hover:text-accent-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:rounded-none lg:border-0 lg:border-b lg:px-0"
      >
        <span>{label}</span>
        <span className="text-xs tabular-nums text-muted-foreground">{count}</span>
      </Link>
    </li>
  );
}

export default function HomeSidebar({ posts }: { posts: PostItem[] }) {
  const series = getAllSeries().sort((a, b) => b.count - a.count);
  return (
    <aside className="lg:sticky lg:top-[calc(var(--header-height)+2rem)] lg:-m-2 lg:max-h-[calc(100dvh-var(--header-height)-3rem)] lg:w-56 lg:shrink-0 lg:self-start lg:overflow-y-auto lg:p-2 lg:[scrollbar-width:thin]">
      {/* 좁은 화면은 이름과 소개가 배너에, 링크가 메뉴·푸터·소개 페이지에 있어 분류만 남긴다. */}
      <div className="hidden lg:block">
        <Image src="/avatar.png" alt="" width={112} height={112} className="size-28 rounded-full ring-1 ring-border" />
        <div className="min-w-0">
          <p className="mt-4 text-lg font-bold tracking-tight">{siteConfig.author}</p>
          <p className="mt-1 text-sm text-muted-foreground"><Tr id="about.targetRole" /></p>
        </div>
      </div>
      <ul className="mt-4 hidden lg:block">
        <li><a href={siteConfig.githubUrl} target="_blank" rel="noreferrer" className={linkClass}><IconGithub width={16} height={16} />GitHub</a></li>
        <li><a href={siteConfig.solvedacUrl} target="_blank" rel="noreferrer" className={linkClass}><Trophy className="size-4" aria-hidden />solved.ac</a></li>
      </ul>
      <nav aria-labelledby="home-categories" className="lg:mt-8">
        <h2 id="home-categories" className="text-base font-semibold"><Tr id="landing.categories" /></h2>
        <ul className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 py-1 lg:mx-0 lg:mt-2 lg:block lg:overflow-visible lg:px-0">
          <Category href="/blog?kind=all" label={<Tr id="landing.allPosts" />} count={posts.length} />
          {series.map((s) => (
            <Category key={s.series} href={`/blog/series/${encodeURIComponent(s.series)}`} label={s.series} count={s.count} series={s.series} />
          ))}
        </ul>
      </nav>
    </aside>
  );
}
