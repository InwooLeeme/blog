import Link from "next/link";
import Tr from "../Tr";
import { siteConfig } from "@/lib/site";

const linkClass =
  "inline-flex min-h-11 items-center underline decoration-foreground/25 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background";

/**
 * 홈 상단 소개. 랜딩 페이지식 큰 문구·버튼 대신, 누가 무엇을 기록하는 곳인지
 * 짧게 밝히고 바로 글 목록으로 이어지게 한다.
 */
export default function EditorialHero() {
  return (
    <section className="bg-background">
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-12 sm:px-6 sm:pt-16 lg:px-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {siteConfig.author}
        </h1>
        <p className="mt-3 max-w-xl text-base leading-7 text-muted-foreground [word-break:keep-all]">
          <Tr id="landing.heroDescription" />
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 text-sm font-medium text-foreground">
          <Link href="/blog" className={linkClass}>
            <Tr id="landing.blogCta" />
          </Link>
          <Link href="/notes" className={linkClass}>
            <Tr id="landing.notesCta" />
          </Link>
          <Link href="/about" className={linkClass}>
            <Tr id="nav.profile" />
          </Link>
        </div>
      </div>
    </section>
  );
}
