import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import {
  getAllPosts,
  getAllTags,
  getPostItemsByTag,
  getPostItemsByKind,
  getPostBySlug,
  getPostSlugs,
  getPostsBySeries,
  getSeriesNavigation,
  getAdjacentPosts,
  getRelatedPosts,
  getPostTopics,
  groupPostsBySeries,
  type PostItem,
  type PostMeta,
} from "./posts.ts";
import { getListSummary } from "../app/blog/_components/filter-posts.ts";

function makePost(slug: string, overrides: Partial<PostMeta> = {}): PostItem {
  return {
    slug,
    meta: { title: slug, date: "2024-01-01", ...overrides },
  };
}

test("getPostItemsByKind: 개발 연재와 분류 없는 글은 아티클에 남는다", () => {
  const fixture = [
    makePost("standalone"),
    makePost("nextjs-part-1", { series: "Next.js 연재" }),
    makePost("explicit-article", { kind: "article", series: "개발 일지" }),
    makePost("solution", { kind: "solve-log", series: "문제 풀이" }),
  ];
  assert.deepEqual(getPostItemsByKind(fixture, "article").map((p) => p.slug), [
    "standalone", "nextjs-part-1", "explicit-article",
  ]);
});

test("getPostItemsByKind: 시리즈 없는 풀이도 포함하고 입력 순서를 보존한다", () => {
  const fixture = [
    makePost("standalone-solution", { kind: "solve-log" }),
    makePost("article", { kind: "article" }),
    makePost("series-solution", { kind: "solve-log", series: "풀이 연재" }),
  ];
  const original = [...fixture];
  assert.deepEqual(getPostItemsByKind(fixture, "solve-log").map((p) => p.slug), [
    "standalone-solution", "series-solution",
  ]);
  assert.deepEqual(fixture, original);
  assert.deepEqual(getPostItemsByKind([], "solve-log"), []);
});

test("getAllTags: dedupes and sorts tags", () => {
  const fixture = [
    makePost("a", { tags: ["b", "a"] }),
    makePost("b", { tags: ["a", "c"] }),
  ];
  assert.deepEqual(getAllTags(fixture), ["a", "b", "c"]);
});

test("getPostItemsByTag: filters posts containing the tag", () => {
  const fixture = [
    makePost("a", { tags: ["x"] }),
    makePost("b", { tags: ["y"] }),
  ];
  assert.deepEqual(
    getPostItemsByTag(fixture, "x").map((p) => p.slug),
    ["a"],
  );
});

test("getPostBySlug: unknown slug returns null", () => {
  assert.equal(getPostBySlug("__does-not-exist__"), null);
});

test("getPostBySlug: memoizes file reads across calls in production", (t) => {
  const [slug] = getPostSlugs();
  assert.ok(slug, "fixture assumption: at least one post file exists");

  const originalEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  const readSpy = t.mock.method(fs, "readFileSync");

  try {
    getPostBySlug(slug);
    const afterFirstCall = readSpy.mock.callCount();
    getPostBySlug(slug);
    assert.equal(
      readSpy.mock.callCount(),
      afterFirstCall,
      "second call should hit the cache instead of reading the file again",
    );
  } finally {
    process.env.NODE_ENV = originalEnv;
  }
});

test("getAllPosts: caches the computed list in production", () => {
  const originalEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";

  try {
    const first = getAllPosts();
    const second = getAllPosts();
    assert.strictEqual(
      second,
      first,
      "second call should return the cached array instead of recomputing",
    );
  } finally {
    process.env.NODE_ENV = originalEnv;
  }
});

const posts = getAllPosts();

test("getAllPosts: sorted by date descending", () => {
  for (let i = 1; i < posts.length; i++) {
    assert.ok(posts[i - 1].meta.date >= posts[i].meta.date);
  }
});

test("getAllPosts: 날짜가 같으면 slug 내림차순", () => {
  for (let i = 1; i < posts.length; i++) {
    const [newer, older] = [posts[i - 1], posts[i]];
    if (newer.meta.date !== older.meta.date) continue;
    assert.ok(newer.slug.localeCompare(older.slug) > 0, `${newer.slug} -> ${older.slug}`);
  }
});

test("getAdjacentPosts: first post has no next, last post has no prev", () => {
  const first = posts[0];
  const last = posts[posts.length - 1];

  const firstAdj = getAdjacentPosts(first.slug);
  assert.equal(firstAdj.next, null);
  assert.equal(firstAdj.prev?.slug, posts[1].slug);

  const lastAdj = getAdjacentPosts(last.slug);
  assert.equal(lastAdj.prev, null);
  assert.equal(lastAdj.next?.slug, posts[posts.length - 2].slug);
});

test("getAdjacentPosts: middle post neighbors match array order", () => {
  const midIdx = Math.floor(posts.length / 2);
  const mid = posts[midIdx];
  const adj = getAdjacentPosts(mid.slug);
  assert.equal(adj.next?.slug, posts[midIdx - 1].slug);
  assert.equal(adj.prev?.slug, posts[midIdx + 1].slug);
});

test("getAdjacentPosts: unknown slug returns nulls", () => {
  assert.deepEqual(getAdjacentPosts("__does-not-exist__"), {
    prev: null,
    next: null,
  });
});

test("getRelatedPosts: excludes itself and respects limit", () => {
  const target = posts.find((p) => (p.meta.tags?.length ?? 0) > 0);
  assert.ok(target, "fixture assumption: at least one tagged post exists");
  const related = getRelatedPosts(target!.slug, 2);
  assert.ok(related.length <= 2);
  assert.ok(related.every((p) => p.slug !== target!.slug));
});

test("getRelatedPosts: unknown slug returns empty array", () => {
  assert.deepEqual(getRelatedPosts("__does-not-exist__"), []);
});

test("getPostTopics: frontmatter 태그와 ProblemMeta 태그를 같은 말끼리 합친다", () => {
  const post = (slug: string) => getPostTopics(getPostBySlug(slug)!);
  assert.deepEqual([...post("dijkstra")].sort(), ["dijkstra", "graph"]);
  assert.ok(post("fenwick_tree").has("fenwick"));
  assert.ok(post("jungol_20261027").has("prefix_sum"));
  assert.ok(post("leetcode_day_002").has("union_find"));
  assert.ok(!post("atcoder_weekday_001").has("atcoder"));
  assert.ok(!post("atcoder_weekday_001").has("implementation"));
});

test("getRelatedPosts: 모든 글에서 결정적이고 자기 자신 없이 주제가 겹치는 발행 글만 고른다", () => {
  for (const { slug } of posts) {
    const topics = getPostTopics(getPostBySlug(slug)!);
    const related = getRelatedPosts(slug);
    assert.ok(related.length <= 3, slug);
    assert.deepEqual(related.map((p) => p.slug), getRelatedPosts(slug).map((p) => p.slug), slug);
    for (const p of related) {
      assert.notEqual(p.slug, slug);
      assert.ok(!p.meta.draft, p.slug);
      assert.ok([...getPostTopics(p)].some((t) => topics.has(t)), `${slug} -> ${p.slug}`);
    }
  }
});

test("getRelatedPosts: AtCoder 글에 같은 시리즈의 최신 글만 되풀이하지 않는다", () => {
  const series = getSeriesNavigation("atcoder_weekday_074")!.series;
  const related = getRelatedPosts("atcoder_weekday_074");
  assert.equal(related.length, 3);
  assert.ok(related.every((p) => p.meta.series !== series));
});

test("getRelatedPosts: 플랫폼 이름이나 시리즈 소속만 겹치면 관련 글이 없다", () => {
  for (const slug of ["boj_20251221_1974", "atcoder_weekday_005", "aws_saa_day_001", "aws_saa_day_004"]) {
    assert.deepEqual(getRelatedPosts(slug), [], slug);
  }
});

test("groupPostsBySeries: groups by series, episodes sorted slug asc within, latest-episode date desc across groups", () => {
  const seriesPosts = posts.filter((p) => !!p.meta.series);
  assert.ok(seriesPosts.length > 0, "fixture assumption: series posts exist");

  const groups = groupPostsBySeries(seriesPosts);
  assert.ok(groups.length > 0);

  for (const group of groups) {
    // 회차는 slug(zero-padded) 오름차순 — getPostsBySeries와 동일 규칙이라 번호 순서대로 읽힌다
    for (let i = 1; i < group.posts.length; i++) {
      assert.ok(group.posts[i - 1].slug.localeCompare(group.posts[i].slug) <= 0);
    }
    assert.equal(group.total, getPostsBySeries(group.series).length);
  }

  const latestDateOf = (groupPosts: (typeof groups)[number]["posts"]) =>
    groupPosts.reduce((max, p) => (p.meta.date > max ? p.meta.date : max), groupPosts[0].meta.date);
  for (let i = 1; i < groups.length; i++) {
    assert.ok(latestDateOf(groups[i - 1].posts) >= latestDateOf(groups[i].posts));
  }
});

test("groupPostsBySeries: posts without series produce no groups", () => {
  const groups = groupPostsBySeries(posts.filter((p) => !p.meta.series));
  assert.deepEqual(groups, []);
});

test("getSeriesNavigation: returns null when post has no series", () => {
  const nonSeries = posts.find((p) => !p.meta.series);
  assert.ok(nonSeries);
  assert.equal(getSeriesNavigation(nonSeries!.slug), null);
});

test("getSeriesNavigation: first/last episode boundaries", () => {
  const seriesName = posts.find((p) => p.meta.series)?.meta.series;
  assert.ok(seriesName);
  const episodes = getPostsBySeries(seriesName!);
  assert.ok(episodes.length > 0);

  const firstNav = getSeriesNavigation(episodes[0].slug);
  assert.equal(firstNav?.prev, null);
  assert.equal(firstNav?.position, 1);
  assert.equal(firstNav?.total, episodes.length);

  const lastNav = getSeriesNavigation(episodes[episodes.length - 1].slug);
  assert.equal(lastNav?.next, null);
  assert.equal(lastNav?.position, episodes.length);
});

test("getSeriesNavigation: client links contain only the neighboring slug and title", () => {
  const series = groupPostsBySeries(posts).find((group) => group.total > 1);
  assert.ok(series, "neighbor link checks require a series with multiple episodes");
  const episodes = getPostsBySeries(series.series);
  assert.ok(episodes.length > 1);
  const nav = getSeriesNavigation(episodes[0].slug);
  assert.deepEqual(nav?.next, {
    slug: episodes[1].slug,
    title: episodes[1].meta.title,
  });
  const lastNav = getSeriesNavigation(episodes.at(-1)!.slug);
  assert.deepEqual(lastNav?.prev, {
    slug: episodes.at(-2)!.slug,
    title: episodes.at(-2)!.meta.title,
  });
  // The cached post remains intact for the article renderer.
  assert.ok(getPostBySlug(episodes[1].slug)?.content);
});

test("발행 글의 요약은 제목을 되풀이하지 않는다", () => {
  const repeated = posts.filter((p) => getListSummary(p.meta.title, p.meta.summary) === null);
  assert.deepEqual(repeated.map((p) => p.slug), []);
});

test("boj_archive는 아티클 목록에 나오지 않는다", () => {
  assert.equal(posts.find((p) => p.slug === "boj_archive")?.meta.kind, "solve-log");
});
