import type { ReactNode } from "react";
import Link from "next/link";
import type { PostMeta } from "@/lib/posts";
import { formatPostDate } from "@/lib/post-display";
import { getListSummary } from "@/app/blog/_components/filter-posts";
import PostCover from "./PostCover";
import Tr from "./Tr";

export const postRowFocus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background";

/**
 * 블로그 목록과 태그 페이지가 함께 쓰는 글 한 줄.
 * 아티클은 제목·요약·날짜·태그와 표지를, 풀이 로그는 날짜·제목·출처만 한 줄로 보여 준다(좁은 화면은 제목 아래에 날짜와 출처).
 * 태그를 어떻게 다룰지(필터 버튼 / 태그 페이지 링크)는 쓰는 쪽이 renderTag로 정한다.
 */
export default function PostRow({
  slug,
  meta,
  renderTag,
}: {
  slug: string;
  meta: PostMeta;
  renderTag: (tag: string) => ReactNode;
}) {
  const compact = meta.kind === "solve-log";
  const title = (
    <Link
      href={`/blog/${slug}`}
      // 한 줄 목록에서는 링크 자체가 터치 영역(44px)을 가져야 한다.
      className={`scroll-mt-14 rounded-sm underline-offset-4 hover:underline ${compact ? "inline-flex min-h-11 items-center" : ""} ${postRowFocus}`}
    >
      {meta.title}
    </Link>
  );

  if (compact) {
    return (
      <article className="flex flex-wrap items-baseline gap-x-4 py-3">
        <time dateTime={meta.date} className="shrink-0 whitespace-nowrap text-sm tabular-nums text-muted-foreground sm:w-32">
          {formatPostDate(meta.date)}
        </time>
        <h2 className="order-first w-full min-w-0 text-base font-medium leading-snug sm:order-none sm:w-auto sm:flex-1">{title}</h2>
        {meta.tags?.slice(0, 1).map(renderTag)}
      </article>
    );
  }

  const summary = getListSummary(meta.title, meta.summary);
  return (
    <article className="group grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 py-6 sm:grid-rows-[auto_1fr] sm:gap-x-8 sm:py-7">
      <div>
        <h2 className="text-lg font-semibold leading-snug tracking-tight [word-break:keep-all] sm:text-2xl">{title}</h2>
        {summary && <p className="mt-2 line-clamp-2 text-sm leading-6 text-foreground/75 sm:mt-3 sm:text-base sm:leading-7">{summary}</p>}
      </div>
      {/* 제목 링크와 같은 곳으로 가므로 키보드와 화면 낭독기에서는 건너뛴다. */}
      <Link href={`/blog/${slug}`} tabIndex={-1} aria-hidden="true" className="sm:row-span-2">
        <PostCover
          post={{ slug, meta }}
          sizes="(max-width: 640px) 80px, 208px"
          className="h-20 w-20 rounded-lg border transition-colors group-hover:border-accent-brand/60 sm:h-auto sm:w-52 sm:rounded-xl"
        />
      </Link>
      <div className="col-span-2 mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground sm:col-span-1 sm:mt-3">
        <time dateTime={meta.date}>{formatPostDate(meta.date)}</time>
        {meta.readingTime && <span><Tr id="post.readingTime" params={{ n: meta.readingTime }} /></span>}
        {meta.tags?.slice(0, 3).map(renderTag)}
      </div>
    </article>
  );
}
