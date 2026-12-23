import Link from "next/link";
import { formatPostDate } from "@/lib/post-display";
import type { NoteUsage } from "@/lib/related";
import Tr from "../Tr";

export default function NoteUsages({ usages }: { usages: NoteUsage[] }) {
  if (usages.length === 0) return null;

  return (
    <section className="mt-12 mb-8" aria-labelledby="note-usages-title">
      <h2 id="note-usages-title" className="mb-4 text-lg font-bold tracking-tight"><Tr id="notes.usedIn" /></h2>
      <ul className="divide-y border-y">
        {usages.map(({ post, problem }) => (
          <li key={post.slug}>
            <Link
              href={problem ? `/blog/${post.slug}#${problem.anchor}` : `/blog/${post.slug}`}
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
