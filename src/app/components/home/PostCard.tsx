import Link from "next/link";
import type { PostItem } from "@/lib/posts";
import { formatPostDate } from "@/lib/post-display";
import PostCover from "../PostCover";

export default function PostCard({ post: { slug, meta }, sizes, compact = false }: { post: PostItem; sizes: string; compact?: boolean }) {
  return (
    <Link
      href={`/blog/${slug}`}
      className={`${compact ? "post-card--compact " : ""}group flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-accent-brand/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
    >
      <PostCover post={{ slug, meta }} sizes={sizes} label />
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <h3 className="line-clamp-2 font-semibold leading-snug tracking-tight [word-break:keep-all] group-hover:text-accent-brand">
          {meta.title}
        </h3>
        {meta.summary ? (
          <p className="post-card__summary mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{meta.summary}</p>
        ) : null}
        <time dateTime={meta.date} className="mt-auto pt-3 text-xs tabular-nums text-muted-foreground">
          {formatPostDate(meta.date)}
        </time>
      </div>
    </Link>
  );
}
