import assert from "node:assert/strict";
import test from "node:test";
import type { PostItem } from "../../../lib/posts.ts";
import { getAllPosts } from "../../../lib/posts.ts";
import { siteConfig } from "../../../lib/site.ts";
import { getEditorialPosts, getFeaturedPosts } from "./editorial-posts.ts";

function makePost(index: number): PostItem {
  return {
    slug: `post-${index}`,
    meta: {
      title: `글 ${index}`,
      date: `2026-09-0${index}`,
    },
  };
}

test("getEditorialPosts: 전달된 최신 순서를 보존하며 6개로 제한한다", () => {
  const posts = [1, 2, 3, 4, 5, 6, 7].map(makePost);
  assert.deepEqual(
    getEditorialPosts(posts).map((post) => post.slug),
    ["post-1", "post-2", "post-3", "post-4", "post-5", "post-6"],
  );
});

test("getEditorialPosts: 원본 배열을 변경하지 않는다", () => {
  const posts = [1, 2, 3, 4, 5].map(makePost);
  const original = posts.slice();
  getEditorialPosts(posts, ["post-2"]);
  assert.deepEqual(posts, original);
});

test("getEditorialPosts: 대표 글을 뺀 나머지로 6개를 채운다", () => {
  const posts = [1, 2, 3, 4, 5, 6, 7, 8].map(makePost);
  assert.deepEqual(
    getEditorialPosts(posts, ["post-2"]).map((post) => post.slug),
    ["post-1", "post-3", "post-4", "post-5", "post-6", "post-7"],
  );
});

test("getFeaturedPosts: 지정한 순서대로 고르고 없는 글은 건너뛴다", () => {
  const posts = [1, 2, 3].map(makePost);
  assert.deepEqual(
    getFeaturedPosts(posts, ["post-3", "missing", "post-1"]).map((post) => post.slug),
    ["post-3", "post-1"],
  );
});

test("설정한 대표 글은 모두 발행돼 있다", () => {
  assert.deepEqual(siteConfig.featuredSlugs, [
    "nasdaq_pattern_chart",
    "mcp_assistant",
    "lighthouse_mobile_performance",
  ]);
  assert.equal(getFeaturedPosts(getAllPosts(), siteConfig.featuredSlugs).length, siteConfig.featuredSlugs.length);
});
