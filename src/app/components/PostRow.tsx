import type { ReactNode } from "react";
import Link from "next/link";
import type { PostMeta } from "@/lib/posts";
import { formatPostDate } from "@/lib/post-display";
import { getListSummary } from "@/app/blog/_components/filter-posts";
import Tr from "./Tr";

export const postRowFocus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background";

/**
 * 블로그 목록과 태그 페이지가 함께 쓰는 글 한 줄.
 * 아티클은 제목·요약·날짜·태그를, 풀이 로그는 날짜·제목·출처만 한 줄로 보여 준다(좁은 화면은 제목 아래에 날짜와 출처).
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
    <article className="py-6 sm:py-7">
      <h2 className="text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{title}</h2>
      {summary && <p className="mt-3 line-clamp-2 text-sm leading-7 text-foreground/75 sm:text-base">{summary}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
        <time dateTime={meta.date}>{formatPostDate(meta.date)}</time>
        {meta.readingTime && <span><Tr id="post.readingTime" params={{ n: meta.readingTime }} /></span>}
        {meta.tags?.slice(0, 3).map(renderTag)}
      </div>
    </article>
  );
}
