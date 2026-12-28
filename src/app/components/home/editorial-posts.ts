import type { PostItem } from "@/lib/posts";

const MAX_POSTS = 6;
const MAX_PER_SERIES = 2;

/** 같은 시리즈는 최신 2편까지만 고르고, 6개가 안 되면 건너뛴 글로 채운다. 순서는 입력(최신순)을 따른다. */
export function getEditorialPosts(posts: PostItem[], exclude: readonly string[] = []): PostItem[] {
  const candidates = posts.filter((post) => !exclude.includes(post.slug));
  const seriesCounts = new Map<string, number>();
  const preferred: PostItem[] = [];
  const skipped: PostItem[] = [];

  for (const post of candidates) {
    const { series } = post.meta;
    const count = series ? seriesCounts.get(series) ?? 0 : 0;
    if (count >= MAX_PER_SERIES) {
      skipped.push(post);
      continue;
    }
    if (series) seriesCounts.set(series, count + 1);
    preferred.push(post);
  }

  const selected = new Set([...preferred, ...skipped].slice(0, MAX_POSTS));
  return candidates.filter((post) => selected.has(post));
}

/** slugs 순서를 그대로 따른다. */
export function getFeaturedPosts(posts: PostItem[], slugs: readonly string[]): PostItem[] {
  return slugs.flatMap((slug) => posts.filter((post) => post.slug === slug));
}
