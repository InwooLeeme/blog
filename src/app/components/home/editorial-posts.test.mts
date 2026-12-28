import assert from "node:assert/strict";
import test from "node:test";
import type { PostItem } from "../../../lib/posts.ts";
import { getAllPosts } from "../../../lib/posts.ts";
import { siteConfig } from "../../../lib/site.ts";
import { getEditorialPosts, getFeaturedPosts } from "./editorial-posts.ts";

function makePost(index: number, series?: string): PostItem {
  return {
    slug: `post-${index}`,
    meta: {
      title: `글 ${index}`,
      date: `2026-09-0${index}`,
      ...(series ? { series } : {}),
    },
  };
}

test("getEditorialPosts: 전달된 최신 순서를 보존하며 6개로 제한한다", () => {
  const posts = [1, 2, 3, 4, 5, 6, 7].map((index) => makePost(index));
  assert.deepEqual(
    getEditorialPosts(posts).map((post) => post.slug),
    ["post-1", "post-2", "post-3", "post-4", "post-5", "post-6"],
  );
});

test("getEditorialPosts: 원본 배열을 변경하지 않는다", () => {
  const posts = [1, 2, 3, 4, 5].map((index) => makePost(index));
  const original = posts.slice();
  getEditorialPosts(posts, ["post-2"]);
  assert.deepEqual(posts, original);
});

test("getEditorialPosts: 대표 글을 뺀 나머지로 6개를 채운다", () => {
  const posts = [1, 2, 3, 4, 5, 6, 7, 8].map((index) => makePost(index));
  assert.deepEqual(
    getEditorialPosts(posts, ["post-2"]).map((post) => post.slug),
    ["post-1", "post-3", "post-4", "post-5", "post-6", "post-7"],
  );
});

test("getEditorialPosts: 같은 시리즈는 최신 2편까지만 고른다", () => {
  const posts = [
    makePost(1, "A"), makePost(2, "A"), makePost(3, "A"), makePost(4, "B"),
    makePost(5, "A"), makePost(6, "B"), makePost(7, "B"), makePost(8), makePost(9),
  ];
  assert.deepEqual(
    getEditorialPosts(posts).map((post) => post.slug),
    ["post-1", "post-2", "post-4", "post-6", "post-8", "post-9"],
  );
});

test("getEditorialPosts: 6개가 안 되면 건너뛴 글을 최신순으로 채우고 입력 순서를 유지한다", () => {
  const posts = [
    makePost(1, "A"), makePost(2, "A"), makePost(3, "A"), makePost(4, "A"),
    makePost(5, "A"), makePost(6, "B"), makePost(7),
  ];
  assert.deepEqual(
    getEditorialPosts(posts).map((post) => post.slug),
    ["post-1", "post-2", "post-3", "post-4", "post-6", "post-7"],
  );
});

test("getEditorialPosts: 시리즈가 없는 글은 편수를 제한하지 않는다", () => {
  const posts = [
    makePost(1), makePost(2), makePost(3), makePost(4, "A"),
    makePost(5, "A"), makePost(6, "A"), makePost(7),
  ];
  assert.deepEqual(
    getEditorialPosts(posts).map((post) => post.slug),
    ["post-1", "post-2", "post-3", "post-4", "post-5", "post-7"],
  );
});

test("getEditorialPosts: 시리즈 글을 건너뛰고 채워도 원본 배열을 변경하지 않는다", () => {
  const posts = [1, 2, 3, 4].map((index) => makePost(index, "A"));
  const original = structuredClone(posts);
  assert.equal(getEditorialPosts(posts).length, 4);
  assert.deepEqual(posts, original);
});

test("getFeaturedPosts: 지정한 순서대로 고르고 없는 글은 건너뛴다", () => {
  const posts = [1, 2, 3].map((index) => makePost(index));
  assert.deepEqual(
    getFeaturedPosts(posts, ["post-3", "missing", "post-1"]).map((post) => post.slug),
    ["post-3", "post-1"],
  );
});

test("설정한 대표 글은 모두 발행돼 있다", () => {
  assert.deepEqual(siteConfig.featuredSlugs, [
    "mcp_assistant",
    "nasdaq_pattern_chart",
    "lighthouse_mobile_performance",
  ]);
  assert.equal(getFeaturedPosts(getAllPosts(), siteConfig.featuredSlugs).length, siteConfig.featuredSlugs.length);
});
