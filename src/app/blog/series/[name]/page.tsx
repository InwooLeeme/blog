import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { Calendar } from "lucide-react";
import { getAllSeries, getPostsBySeries } from "@/lib/posts";
import { getCoverHue, renderSeriesPathSvg } from "@/lib/post-cover";
import { starPath } from "@/lib/star-atlas-svg";
import { formatPostDate } from "@/lib/post-display";
import { cn } from "@/lib/utils";
import Tr from "@/app/components/Tr";
import { shareMetadata } from "@/lib/share-metadata";
import SeriesReading, { ReadMark } from "@/app/components/series/SeriesReading";
import { contentCardClass, contentCardInteractionClass } from "@/lib/ui-styles";

export function generateStaticParams() {
  return getAllSeries().map(({ series }) => ({ name: series }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>;
}): Promise<Metadata> {
  const { name: rawName } = await params;
  const name = decodeURIComponent(rawName);
  const title = `${name} 시리즈`;
  const description = `"${name}" 시리즈의 전체 글 목록입니다.`;
  const url = `/blog/series/${rawName}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    ...shareMetadata({ title, description, url }),
  };
}

export default async function SeriesDetailPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name: rawName } = await params;
  const name = decodeURIComponent(rawName);
  const posts = getPostsBySeries(name);
  if (posts.length === 0) return notFound();

  return (
    <div className="w-full max-w-3xl mx-auto mt-6 px-4 md:px-6 lg:px-8" data-series-page style={{ "--cover-hue": getCoverHue({ series: name }) } as CSSProperties}>
      <header className="post-cover series-hero mb-8">
        <div dangerouslySetInnerHTML={{ __html: renderSeriesPathSvg(name, posts.length, 96) }} />
        <div className="px-5 pb-6 md:px-8 md:pb-8">
          <p className="text-sm font-medium opacity-80">
            <Tr id="series.label" />
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight md:text-4xl">
            {name}
          </h1>
          <p className="mt-2 text-sm opacity-80">
            <Tr id="series.allEpisodes" params={{ n: posts.length }} />
            <SeriesReading slugs={posts.map((p) => p.slug)} />
          </p>
        </div>
      </header>

      <ol className="mt-4">
        {posts.map((p, i) => {
          const isLast = i === posts.length - 1;
          return (
            <li key={p.slug} data-episode={i} className={cn("series-episode relative flex gap-4", !isLast && "pb-5")}>
              <div className="relative w-5 shrink-0">
                {!isLast && (
                  <span
                    aria-hidden
                    className="series-rail"
                  />
                )}
                <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("series-star", isLast && "series-star--latest")}>
                  <path d={starPath({ x: 12, y: 12, r: 12 })} />
                </svg>
              </div>

              <Link
                href={`/blog/${p.slug}`}
                className={cn(contentCardClass, contentCardInteractionClass, "group min-w-0 flex-1 p-4")}
              >
                <div className="flex items-baseline gap-2">
                  <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                    {i + 1}.
                  </span>
                  <h2 className="font-bold leading-snug line-clamp-2 group-hover:underline group-hover:underline-offset-4">
                    {p.meta.title}
                  </h2>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" aria-hidden />
                  <time dateTime={p.meta.date}>{formatPostDate(p.meta.date)}</time>
                  {p.meta.readingTime ? (
                    <>
                      <span aria-hidden>·</span>
                      <Tr id="post.readingTime" params={{ n: p.meta.readingTime }} />
                    </>
                  ) : null}
                  <ReadMark slug={p.slug} />
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
