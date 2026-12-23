import assert from "node:assert/strict";
import test from "node:test";
import { getNoteBySlug, getNoteSlugs } from "./notes.ts";
import { getAllPosts, getPostTopics } from "./posts.ts";
import { extractProblems } from "./problems.ts";
import { getNoteUsages, getRelatedNotes } from "./related.ts";
import { normalizeTopic, toTopics } from "./topics.ts";

const noteNames = (slug: string) => getRelatedNotes(slug).map((n) => n.slug.join("/"));
const usedBy = (...slug: string[]) => getNoteUsages(slug).map((u) => u.post.slug);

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

test("다익스트라·펜윅 글과 노트가 서로 가리킨다", () => {
  assert.deepEqual(noteNames("dijkstra"), ["graph/Dijkstra"]);
  assert.equal(usedBy("graph", "Dijkstra")[0], "dijkstra");
  assert.ok(noteNames("fenwick_tree").includes("DataStructure/Fenwick"));
  assert.deepEqual(usedBy("DataStructure", "Fenwick"), ["fenwick_tree"]);
});

test("getRelatedNotes: graph처럼 넓은 주제만으로 그래프 노트를 늘어놓지 않는다", () => {
  assert.deepEqual(noteNames("cs_review_data_structures_20261101"), []);
  assert.deepEqual(noteNames("__does-not-exist__"), []);
  for (const { slug } of getAllPosts()) assert.ok(getRelatedNotes(slug).length <= 3, slug);
});

test("getNoteUsages: 설명 글이 풀이보다 앞서고 카드에서 온 일치는 그 문제를 가리킨다", () => {
  const usages = getNoteUsages(["graph", "Dijkstra"]);
  assert.equal(usages[0].problem, undefined);
  const card = usages.find((u) => u.post.slug === "atcoder_weekday_074")!;
  assert.equal(card.problem?.title, "D - Safe School Route");
  assert.equal(card.problem?.anchor, "d---safe-school-route");
});

test("getNoteUsages: 최대 5개의 발행 글을 중복 없이 결정적으로 고른다", () => {
  for (const slug of getNoteSlugs()) {
    const usages = getNoteUsages(slug);
    const topics = toTopics(getNoteBySlug(slug)!.meta.topics ?? []);
    assert.ok(usages.length <= 5);
    assert.equal(new Set(usages.map((u) => u.post.slug)).size, usages.length);
    assert.deepEqual(usages, getNoteUsages(slug));
    for (const { post, problem } of usages) {
      assert.ok(!post.meta.draft, post.slug);
      assert.ok([...getPostTopics(post)].some((t) => topics.has(t)), post.slug);
      if (problem) assert.ok(extractProblems(post.content!).some((p) => p.anchor === problem.anchor));
    }
  }
});
