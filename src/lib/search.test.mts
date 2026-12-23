import assert from "node:assert/strict";
import test from "node:test";
import Fuse from "fuse.js";
import { getAllPosts } from "./posts.ts";
import { getNoteBySlug, getNoteSlugs } from "./notes.ts";
import { createSearcher, resultHref, type SearchItem } from "./search.ts";
import { toSearchItem, toSearchText } from "./search-index.ts";

const real = [
  ...getAllPosts().map(({ slug, meta, content }) =>
    toSearchItem({
      type: "post",
      slug,
      title: meta.title,
      summary: meta.summary ?? "",
      tags: meta.tags ?? [],
      content,
    }),
  ),
  ...getNoteSlugs().map((slug) => {
    const note = getNoteBySlug(slug);
    return toSearchItem({
      type: "note",
      slug: slug.join("/"),
      title: note?.meta.title ?? slug[slug.length - 1],
      summary: note?.meta.description ?? "",
      tags: [],
      content: note?.content,
    });
  }),
];
const searchReal = createSearcher(real, Fuse);
const slugs = (query: string) => searchReal(query).map((r) => r.item.slug);

const item = (slug: string, fields: Partial<SearchItem> = {}): SearchItem => ({
  type: "post",
  slug,
  title: slug,
  summary: "",
  tags: [],
  body: "",
  problems: [],
  ...fields,
});

test("본문 정리는 태그만 지우고 수식·비교식·식별자를 남긴다", () => {
  const text = toSearchText(
    [
      "## [<span style={{ color: \"#ec9a00\" }}>G3</span>] 약수 게임",
      "$a<b$ 이고 c < d > e 이다. `map<string, int>` 와 run_command_pipeline, _강조_",
      "<Definition term=\"Fenwick Tree\">설명 [링크](https://example.com/a_(b))</Definition><br/ >",
      "```cpp",
      "int hidden_code;",
      "```",
    ].join("\n"),
  );

  assert.equal(
    text,
    "[G3] 약수 게임 a<b 이고 c < d > e 이다. map<string, int> 와 run_command_pipeline, 강조 Fenwick Tree 설명 링크",
  );
});

test("본문을 자르지 않는다", () => {
  assert.ok(toSearchText(`${"가 ".repeat(4000)}끝말`).endsWith("끝말"));
});

test("제목 > 문제 제목 > 태그 > 요약 > 본문 순이고 같은 점수는 색인 순서를 지킨다", () => {
  const search = createSearcher(
    [
      item("scattered", { body: "graph 그리고 theory" }),
      item("body", { body: "about graph theory" }),
      item("summary", { summary: "graph theory" }),
      item("tag", { tags: ["graph theory"] }),
      item("problem", { problems: [{ title: "Graph Theory 101", anchor: "p", tags: [] }] }),
      item("contains", { title: "Intro to Graph Theory" }),
      item("exact", { title: "Graph Theory" }),
      item("body2", { body: "graph theory again" }),
    ],
    Fuse,
  );

  assert.deepEqual(
    search("  GRAPH   theory ").map((r) => r.item.slug),
    ["exact", "contains", "problem", "tag", "summary", "body", "body2", "scattered"],
  );
});

test("띄어쓰기와 _ - 차이를 무시하되 단어 중간에서 이어 붙이지 않는다", () => {
  const search = createSearcher(
    [
      item("korean", { body: "누적 합을 쓴다" }),
      item("snake", { body: "union_find 구현" }),
      item("accident", { body: "class rf" }),
    ],
    Fuse,
  );

  assert.deepEqual(search("누적합").map((r) => r.item.slug), ["korean"]);
  assert.deepEqual(search("union find").map((r) => r.item.slug), ["snake"]);
  assert.deepEqual(search("unionfind").map((r) => r.item.slug), ["snake"]);
  assert.deepEqual(search("ssrf"), []);
});

test("일치한 구간을 담은 발췌와 문제 링크를 돌려준다", () => {
  const search = createSearcher(
    [
      item("long", { body: `${"앞 ".repeat(100)}ＳＳＲＦ 취약점 ${"뒤 ".repeat(100)}` }),
      item("cards", {
        problems: [
          { title: "A - Coupon Book", anchor: "a", tags: [] },
          { title: "B - Coupon", anchor: "b", tags: ["dp"] },
        ],
      }),
    ],
    Fuse,
  );

  const [{ match }] = search("ssrf");
  assert.ok(match);
  assert.equal(match.text.slice(match.start, match.end), "SSRF");
  assert.ok(match.text.startsWith("…") && match.text.endsWith("…"));
  assert.equal(resultHref(search("coupon")[0]), "/blog/cards#b");
  assert.equal(resultHref(search("dp")[0]), "/blog/cards#b");
});

test("실제 글: 문제 제목으로 그 문제까지 찾는다", () => {
  assert.equal(
    resultHref(searchReal("Merchant on the Highway")[0]),
    "/blog/atcoder_weekday_001#d---merchant-on-the-highway",
  );
  assert.equal(slugs("Discount Coupon")[0], "atcoder_weekday_001");
  assert.equal(resultHref(searchReal("4Sum")[0]), "/blog/leetcode_day_004#4sum-ii");
  assert.deepEqual(slugs("4Sum"), ["leetcode_day_004"]);
});

test("실제 글: 본문 뒷부분을 찾고 무관한 글을 섞지 않는다", () => {
  assert.deepEqual(slugs("SSRF"), ["mcp_assistant"]);
  assert.deepEqual(slugs("CSPRNG"), ["mcp_assistant"]);
  assert.deepEqual(slugs("run_command_pipeline"), ["mcp_assistant"]);

  const results = searchReal("이분 탐색");
  assert.ok(results.length > 0);
  for (const { item } of results) {
    const text = JSON.stringify(item);
    assert.ok(text.includes("이분") && text.includes("탐색"), item.slug);
  }
  // 구절이 그대로 있는 글이 두 단어가 흩어진 글보다 앞선다.
  const phrase = results.map(({ item }) => JSON.stringify(item).includes("이분 탐색"));
  assert.deepEqual(phrase, [...phrase].sort((a, b) => Number(b) - Number(a)));
});

test("실제 글: 한 글자 오타는 찾고 뜻 없는 검색어는 비운다", () => {
  assert.equal(
    resultHref(searchReal("Merchent on the Highway")[0]),
    "/blog/atcoder_weekday_001#d---merchant-on-the-highway",
  );
  for (const query of ["asdfgh", "qwzxv", "zzzzzz", "zxcvb asdf", "   "]) {
    assert.deepEqual(searchReal(query), [], query);
  }
});
