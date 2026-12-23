import type { ReactNode } from "react";
import Link from "next/link";
import type { PostItem } from "@/lib/posts";
import { formatPostDate } from "@/lib/post-display";
import { siteConfig } from "@/lib/site";
import Tr from "../Tr";
import { getEditorialPosts, getFeaturedPosts } from "./editorial-posts";

/**
 * 대표 글과 최근 글 — 큰 대표 카드 없이 날짜와 제목이 한 줄씩 이어지는 목록.
 * 글의 위계는 제목 굵기로만 주고, 태그는 색 대신 작은 회색 글씨로 둔다.
 * 대표 글은 최근 글에서 빼서 같은 글이 두 번 나오지 않는다.
 */
export default function EditorialRecentPosts({ posts }: { posts: PostItem[] }) {
  return (
    <>
      <PostList
        id="featured-posts"
        title={<Tr id="landing.featured" />}
        posts={getFeaturedPosts(posts, siteConfig.featuredSlugs)}
      />
      <PostList
        id="recent-posts"
        title={<Tr id="landing.recent" />}
        posts={getEditorialPosts(posts, siteConfig.featuredSlugs)}
        action={
          <Link
            href="/blog"
            className="inline-flex min-h-11 items-center text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Tr id="landing.morePosts" />
          </Link>
        }
      />
    </>
  );
}

function PostList({ id, title, posts, action }: { id: string; title: ReactNode; posts: PostItem[]; action?: ReactNode }) {
  if (posts.length === 0) return null;

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-20 bg-background"
    >
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex min-h-11 items-center justify-between gap-4 border-b pb-3">
          <h2 id={`${id}-title`} className="text-base font-semibold">
            {title}
          </h2>
          {action}
        </div>

        <ol className="divide-y">
          {posts.map(({ slug, meta }) => (
            <li key={slug}>
              <Link
                href={`/blog/${slug}`}
                className="group grid gap-1 py-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background sm:grid-cols-[7.5rem_1fr] sm:gap-6"
              >
                <time
                  dateTime={meta.date}
                  className="pt-0.5 text-sm tabular-nums text-muted-foreground"
                >
                  {formatPostDate(meta.date)}
                </time>
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold leading-snug tracking-tight [word-break:keep-all] group-hover:underline group-hover:decoration-foreground/30 group-hover:underline-offset-4">
                    {meta.title}
                  </h3>
                  {meta.summary ? (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-muted-foreground">
                      {meta.summary}
                    </p>
                  ) : null}
                  {meta.tags?.length ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      {meta.tags.slice(0, 3).join(" · ")}
                    </p>
                  ) : null}
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
