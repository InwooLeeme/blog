import type { PostItem } from "@/lib/posts";

export function getEditorialPosts(posts: PostItem[], exclude: readonly string[] = []): PostItem[] {
  return posts.filter((post) => !exclude.includes(post.slug)).slice(0, 6);
}

/** slugs 순서를 그대로 따른다. */
export function getFeaturedPosts(posts: PostItem[], slugs: readonly string[]): PostItem[] {
  return slugs.flatMap((slug) => posts.filter((post) => post.slug === slug));
}
