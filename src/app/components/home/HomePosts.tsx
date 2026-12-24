import type { ReactNode } from "react";
import Link from "next/link";
import type { PostItem } from "@/lib/posts";
import { siteConfig } from "@/lib/site";
import Tr from "../Tr";
import PostCard from "./PostCard";
import { getEditorialPosts, getFeaturedPosts } from "./editorial-posts";

function Section({ id, title, action, children }: { id: string; title: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <div className="flex min-h-11 items-center justify-between gap-4 border-b">
        <h2 id={`${id}-title`} className="text-xl font-bold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function HomePosts({ posts }: { posts: PostItem[] }) {
  const recent = getEditorialPosts(posts, siteConfig.featuredSlugs);
  return (
    <div className="min-w-0 flex-1 space-y-12">
      <Section id="featured-posts" title={<Tr id="landing.featured" />}>
        <ul className="mt-5 grid gap-5 sm:grid-cols-3">
          {getFeaturedPosts(posts, siteConfig.featuredSlugs).map((post) => (
            <li key={post.slug}><PostCard post={post} sizes="(max-width: 640px) 100vw, 280px" /></li>
          ))}
        </ul>
      </Section>
      <Section
        id="recent-posts"
        title={<Tr id="landing.recent" />}
        action={
          <Link href="/blog" className="inline-flex min-h-11 items-center text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Tr id="landing.morePosts" />
          </Link>
        }
      >
        <ul className="post-masonry mt-5">
          {[0, 1].map((column) => (
            <li key={column} className="post-masonry__column">
              <ul>
                {recent.map((post, index) =>
                  index % 2 === column ? (
                    <li key={post.slug} style={{ order: index }}>
                      <PostCard post={post} sizes="(max-width: 640px) 100vw, 430px" compact />
                    </li>
                  ) : null,
                )}
              </ul>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
