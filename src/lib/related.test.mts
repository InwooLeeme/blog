import assert from "node:assert/strict";
import test from "node:test";
import { assertNoteTopics, getNoteBySlug, getNoteSlugs, type NoteItem } from "./notes.ts";
import {
  getAllPosts,
  getPostTopics,
  rankRelatedPosts,
  type PostItem,
  type PostKind,
} from "./posts.ts";
import { extractBodyTags, extractProblems, normalizeProblemTag } from "./problems.ts";
import { getNoteUsages, getRelatedNotes, rankNotes, rankUsagePosts } from "./related.ts";
import { normalizeTopic, toTopics } from "./topics.ts";

const noteNames = (slug: string) => getRelatedNotes(slug).map((n) => n.slug.join("/"));
const usedBy = async (...slug: string[]) => (await getNoteUsages(slug)).usages.map((u) => u.post.slug);
const post = (slug: string, date: string, tags: string[], kind: PostKind = "article"): PostItem => ({
  slug,
  meta: { title: slug, date, tags, kind },
});
const note = (title: string, topics: string[]): NoteItem => ({
  slug: ["x", title],
  meta: { title, topics },
  content: "",
});
const slugsOf = (items: PostItem[]) => items.map((p) => p.slug);

test("normalizeTopic: 대소문자와 한영 표기를 합친다", () => {
  assert.equal(normalizeTopic("다익스트라"), normalizeTopic("Dijkstra"));
  assert.equal(normalizeTopic("펜윅 트리"), "fenwick");
  assert.equal(normalizeTopic("unionfind"), "union_find");
  assert.equal(toTopics(["DP", "dp", "BOJ", "알고리즘"]).size, 1);
});

test("모든 노트에 topics가 있다", () => {
  for (const slug of getNoteSlugs()) {
    assert.ok(toTopics(getNoteBySlug(slug)!.meta.topics ?? []).size > 0, slug.join("/"));
  }
});

test("다익스트라·펜윅 글과 노트가 서로 가리킨다", async () => {
  assert.deepEqual(noteNames("dijkstra"), ["graph/Dijkstra"]);
  assert.equal((await usedBy("graph", "Dijkstra"))[0], "dijkstra");
  assert.ok(noteNames("fenwick_tree").includes("DataStructure/Fenwick"));
  assert.deepEqual(await usedBy("DataStructure", "Fenwick"), ["fenwick_tree"]);
});

test("getRelatedNotes: graph처럼 넓은 주제만으로 그래프 노트를 늘어놓지 않는다", () => {
  assert.deepEqual(noteNames("cs_review_data_structures_20261101"), []);
  assert.deepEqual(noteNames("__does-not-exist__"), []);
  for (const { slug } of getAllPosts()) assert.ok(getRelatedNotes(slug).length <= 4, slug);
});

test("getNoteUsages: 설명 글이 풀이보다 앞서고 카드에서 온 일치는 그 문제를 가리킨다", async () => {
  const { usages } = await getNoteUsages(["graph", "Dijkstra"], 100);
  assert.equal(usages[0].problem, undefined);
  const card = usages.find((u) => u.post.slug === "atcoder_weekday_074")!;
  assert.equal(card.problem?.title, "D - Safe School Route");
  assert.equal(card.anchor, "d---safe-school-route");
});

test("getNoteUsages: 본문 태그에서 온 일치는 바로 앞 제목을 가리킨다", async () => {
  const { usages } = await getNoteUsages(["graph", "Dijkstra"], 100);
  const anchor = (slug: string) => usages.find((u) => u.post.slug === slug)?.anchor;
  assert.equal(anchor("atcoder_weekday_050"), "4-d---city-walk-and-tolls");
  assert.equal(anchor("boj_20251213_34295"), "-rocky-mountain-road-trip");
});

test("getNoteUsages: 최대 5개의 발행 글을 중복 없이 결정적으로 고르고 전체 개수를 알려 준다", async () => {
  for (const slug of getNoteSlugs()) {
    const { usages, total } = await getNoteUsages(slug);
    const topics = toTopics(getNoteBySlug(slug)!.meta.topics ?? []);
    assert.equal(usages.length, Math.min(total, 5));
    assert.equal(total, getAllPosts().filter((p) => [...getPostTopics(p)].some((t) => topics.has(t))).length);
    assert.equal(new Set(usages.map((u) => u.post.slug)).size, usages.length);
    assert.deepEqual(usages, (await getNoteUsages(slug)).usages);
    for (const { post, problem } of usages) {
      assert.ok(!post.meta.draft, post.slug);
      assert.ok([...getPostTopics(post)].some((t) => topics.has(t)), post.slug);
      if (problem) assert.ok(extractProblems(post.content!).some((p) => p.anchor === problem.anchor));
    }
  }
});

test("본문 태그 줄의 주제로 글과 노트를 잇는다", () => {
  assert.ok(noteNames("boj_20251216_6786").includes("graph/Dinic"));
  assert.ok(noteNames("boj_20251213_20294").includes("graph/HopcroftKarp"));
  assert.ok(noteNames("atcoder_weekday_070").includes("DP/tsp"));
  assert.ok(noteNames("boj_20251204_18263").includes("graph/HLD"));
  assert.ok(!noteNames("boj_20251222_20860").includes("DP/tsp"));
});

test("extractBodyTags: 목록 태그 줄만 읽고 코드블록은 건너뛴다", () => {
  const mdx = [
    "- **tag** : max_flow, unionfind",
    "* Tags: dp,",
    "```",
    "- tag : mst",
    "```",
    "    image: a:${IMAGE_TAG:-local}",
    "tag : lca",
    "- tagline : hld",
  ].join("\r\n");
  assert.deepEqual(extractBodyTags(mdx), [
    { tags: ["max_flow", "union_find"], line: 1 },
    { tags: ["dp"], line: 2 },
  ]);
});

test("Object 기본 속성과 같은 태그도 그대로 둔다", () => {
  for (const tag of ["constructor", "__proto__", "toString"]) {
    assert.equal(normalizeProblemTag(tag), tag);
    assert.equal(normalizeTopic(tag), tag.toLowerCase());
  }
});

test("assertNoteTopics: 문자열 배열이 아니면 노트 파일 이름을 알려 준다", () => {
  for (const topics of ["dijkstra", 3, null, [1], ["a", null], {}]) {
    assert.throws(() => assertNoteTopics({ topics }, "graph/Broken.mdx"), /graph\/Broken\.mdx/);
  }
  assertNoteTopics({}, "a.mdx");
  assertNoteTopics({ topics: [] }, "a.mdx");
});

test("rankRelatedPosts: 흔한 주제 둘보다 드문 주제 하나가 앞선다", () => {
  const posts = [
    post("current", "2024-01-01", ["rare", "c1", "c2"]),
    post("common", "2024-03-01", ["c1", "c2"]),
    post("rare", "2024-02-01", ["rare"]),
    ...Array.from({ length: 6 }, (_, i) => post(`filler${i}`, "2023-01-01", ["c1", "c2"])),
    ...Array.from({ length: 3 }, (_, i) => post(`other${i}`, "2023-01-01", [])),
  ];
  assert.deepEqual(slugsOf(rankRelatedPosts(posts, "current", 2)), ["rare", "common"]);
});

test("rankRelatedPosts: 점수가 먼저이고, 동률이면 최신순 다음 slug순", () => {
  const posts = [
    post("current", "2024-01-01", ["a", "b"]),
    post("both", "2020-01-01", ["a", "b"]),
    post("a-older", "2024-02-01", ["a"]),
    post("newer-z", "2024-03-01", ["a"]),
    post("newer-a", "2024-03-01", ["a"]),
    post("unrelated", "2025-01-01", []),
  ];
  assert.deepEqual(slugsOf(rankRelatedPosts(posts, "current", 4)), ["both", "newer-a", "newer-z", "a-older"]);
});

test("rankNotes: 드문 주제의 노트가 먼저 온다", () => {
  const posts = [
    post("current", "2024-01-01", ["rare", "common"]),
    post("filler", "2024-01-01", ["common"]),
    post("other", "2024-01-01", []),
  ];
  const notes = [note("A", ["common"]), note("B", ["rare"])];
  assert.deepEqual(rankNotes(posts, "current", notes).map((n) => n.meta.title), ["B", "A"]);
});

test("rankRelatedPosts: 주제를 잔뜩 모은 글보다 같은 주제에 집중한 글이 앞선다", () => {
  const posts = [
    post("current", "2024-01-01", ["a"]),
    post("grab-bag", "2024-03-01", ["a", "b", "c", "d"]),
    post("focused", "2024-02-01", ["a"]),
    post("other", "2024-01-01", []),
  ];
  assert.deepEqual(slugsOf(rankRelatedPosts(posts, "current")), ["focused", "grab-bag"]);
});

test("rankNotes: 같은 주제의 노트가 다른 주제의 노트를 밀어내지 않는다", () => {
  const posts = [
    post("current", "2024-01-01", ["x", "y"]),
    post("second", "2024-01-01", ["y"]),
    post("other", "2024-01-01", []),
  ];
  const notes = [note("X1", ["x"]), note("X2", ["x"]), note("Y", ["y"])];
  assert.deepEqual(rankNotes(posts, "current", notes, 2).map((n) => n.meta.title), ["X1", "Y"]);
});

test("rankUsagePosts: 아티클이 먼저이고 그 안에서는 최신순", () => {
  const posts = [
    post("log-a", "2024-01-01", ["a"], "solve-log"),
    post("article-a", "2023-01-01", ["a"]),
    post("log-b", "2024-05-01", ["a"], "solve-log"),
    post("article-b", "2023-05-01", ["a"]),
  ];
  assert.deepEqual(slugsOf(rankUsagePosts(posts, new Set(["a"]))), [
    "article-b", "article-a", "log-b", "log-a",
  ]);
});

test("관련 노트는 글이 쓴 HLD까지 빠뜨리지 않는다", () => {
  assert.ok(noteNames("atcoder_weekday_074").includes("graph/HLD"));
});
