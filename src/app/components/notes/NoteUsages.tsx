import Link from "next/link";
import { formatPostDate } from "@/lib/post-display";
import type { NoteUsage } from "@/lib/related";
import Tr from "../Tr";

export default function NoteUsages({ usages, total }: { usages: NoteUsage[]; total: number }) {
  if (usages.length === 0) return null;

  return (
    <section className="mt-12 mb-8" aria-labelledby="note-usages-title">
      <h2 id="note-usages-title" className="mb-4 text-lg font-bold tracking-tight"><Tr id="notes.usedIn" /></h2>
      {total > usages.length ? (
        <p className="-mt-2 mb-3 text-xs text-muted-foreground">
          <Tr id="blog.visibleCount" params={{ total, shown: usages.length }} />
        </p>
      ) : null}
      <ul className="divide-y border-y">
        {usages.map(({ post, problem, anchor }) => (
          <li key={post.slug}>
            <Link
              href={anchor ? `/blog/${post.slug}#${anchor}` : `/blog/${post.slug}`}
              className="group flex min-h-11 flex-col gap-1 py-3 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="font-semibold leading-snug break-words group-hover:underline group-hover:underline-offset-4">
                {problem?.title ?? post.meta.title}
              </span>
              <span className="text-xs text-muted-foreground">
                {problem ? `${post.meta.title} · ` : null}
                <time dateTime={post.meta.date}>{formatPostDate(post.meta.date)}</time>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
