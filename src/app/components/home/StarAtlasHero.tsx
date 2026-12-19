import Link from "next/link";
import Tr from "../Tr";
import { siteConfig } from "@/lib/site";
import type { PostItem } from "@/lib/posts";
import { buildStarAtlas } from "@/lib/star-atlas";
import { renderStarAtlasSvg } from "@/lib/star-atlas-svg";

const linkClass =
  "inline-flex min-h-11 items-center underline decoration-current/30 underline-offset-4 transition-colors hover:decoration-current focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--atlas-sky)]";

/**
 * 홈 상단 — 지금까지 쓴 글을 별로 그린 성도.
 * 아티클은 밝은 별, 풀이 로그는 작은 별, 같은 시리즈는 별자리 선으로 잇는다.
 * 빌드 때 그려지는 인라인 SVG라 클라이언트 JS가 없고, 움직임은 CSS 반짝임뿐이다.
 */
export default function StarAtlasHero({ posts }: { posts: PostItem[] }) {
  const atlas = buildStarAtlas(posts);
  const { latest } = atlas;

  return (
    <section className="bg-background">
      <div className="mx-auto max-w-6xl px-4 pb-4 pt-6 sm:px-6 sm:pt-10 lg:px-8">
        <figure className="star-atlas overflow-hidden rounded-xl border">
          <div className="flex items-start justify-between gap-6 px-5 pt-6 sm:px-8 sm:pt-8">
            <div className="min-w-0">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{siteConfig.author}</h1>
              <p className="atlas-muted mt-3 max-w-xl text-base leading-7 [word-break:keep-all]">
                <Tr id="landing.heroDescription" />
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 text-sm font-medium">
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
            {atlas.firstDate && atlas.lastDate ? (
              <dl className="atlas-muted hidden shrink-0 text-right font-mono text-[11px] uppercase leading-5 tracking-[0.12em] sm:block">
                <dt className="sr-only">Chart</dt>
                <dd>Star atlas</dd>
                <dt className="sr-only">Objects</dt>
                <dd className="tabular-nums">{atlas.stars.length} objects</dd>
                <dt className="sr-only">Epoch</dt>
                <dd className="tabular-nums">
                  {atlas.firstDate.slice(0, 7).replace("-", ".")} — {atlas.lastDate.slice(0, 7).replace("-", ".")}
                </dd>
              </dl>
            ) : null}
          </div>

          {/* SVG는 문자열로 넣어 hydration에서 뺀다 — 자세한 이유는 renderStarAtlasSvg 참고 */}
          <div className="atlas-frame" dangerouslySetInnerHTML={{ __html: renderStarAtlasSvg(atlas) }} />

          <figcaption className="atlas-muted flex flex-wrap items-center gap-x-5 gap-y-1 px-5 pb-4 pt-2 font-mono text-[11px] sm:px-8 sm:pb-5">
            <span className="sr-only">
              <Tr id="landing.atlasSummary" params={{ n: atlas.stars.length }} />
            </span>
            <span aria-hidden="true" className="inline-flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 14 14" className="atlas-legend">
                <path className="atlas-star__spike" d="M2 7H12M7 2V12" />
                <circle className="atlas-star__core" cx="7" cy="7" r="2.4" />
              </svg>
              <Tr id="blog.articles" />
            </span>
            <span aria-hidden="true" className="inline-flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 14 14" className="atlas-legend">
                <circle className="atlas-star__core" cx="7" cy="7" r="1.6" />
              </svg>
              <Tr id="blog.solveLogs" />
            </span>
            <span aria-hidden="true" className="inline-flex items-center gap-2">
              <svg width="18" height="14" viewBox="0 0 18 14" className="atlas-legend atlas-constellation">
                <polyline points="1,10 8,4 17,8" />
              </svg>
              <Tr id="landing.atlasSeries" />
            </span>
            {latest ? (
              <span aria-hidden="true" className="inline-flex min-w-0 max-w-full items-center gap-2 whitespace-nowrap">
                <svg width="14" height="14" viewBox="0 0 14 14" className="atlas-legend atlas-latest">
                  <circle cx="7" cy="7" r="5" />
                </svg>
                <Tr id="landing.atlasLatest" />
                <Link
                  href={`/blog/${latest.slug}`}
                  tabIndex={-1}
                  className="atlas-latest-link truncate underline decoration-current/30 underline-offset-4 hover:decoration-current"
                >
                  {latest.title}
                </Link>
              </span>
            ) : null}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
