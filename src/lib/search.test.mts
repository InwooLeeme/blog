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

test("실제 글: 짧은 검색어가 문제 번호와 제목에 걸쳐 일치하지 않는다", () => {
  const dp = searchReal("dp");
  assert.ok(dp.length > 0);
  for (const { item, match } of dp.slice(0, 5)) {
    const tags = [...item.tags, ...item.problems.flatMap((p) => p.tags)];
    assert.ok(tags.some((tag) => tag.toLowerCase().includes("dp")), item.slug);
    if (match?.anchor) {
      const problem = item.problems.find((p) => p.anchor === match.anchor);
      assert.ok(problem?.tags.some((tag) => tag.includes("dp")), match.text);
    }
  }
  for (const query of ["dp", "cs", "cd"]) {
    for (const { match } of searchReal(query)) {
      if (!match || match.end === match.start) continue;
      const hit = match.text.slice(match.start, match.end).toLowerCase();
      assert.ok(!/^[a-h] - /.test(hit), `${query}: ${match.text}`);
    }
  }
});

test("긴 검색어와 정규식 기호에도 예외 없이 동작한다", () => {
  for (const query of ["a".repeat(9000), "가 ".repeat(9000), "ﷺ".repeat(500)]) {
    assert.doesNotThrow(() => searchReal(query));
  }
  const long = createSearcher([item("long", { body: "x".repeat(300) })], Fuse);
  assert.equal(long("x".repeat(9000)).length, 1);

  const search = createSearcher([item("symbols", { body: "c++ (a) [b] .* \\d $" })], Fuse);
  for (const query of ["c++", "(", "[", ")", "]", ".*", "\\d", "$", "(a) [b]"]) {
    assert.deepEqual(search(query).map((r) => r.item.slug), ["symbols"], query);
  }
  for (const query of ["?", "{", "|", "^"]) assert.deepEqual(search(query), [], query);
});

test("구분 기호뿐인 검색어는 결과가 없다", () => {
  for (const query of ["-", "_", "--", " - _ "]) {
    assert.deepEqual(searchReal(query), [], query);
  }
});

test("흐린 검색 문턱을 넘지 못하는 검색어는 결과가 없다", () => {
  const search = createSearcher([item("post", { title: "dijkstra" })], Fuse);

  assert.equal(search("dijkstre").length, 1);
  assert.deepEqual(search("dijzzzra"), []);
  assert.deepEqual(search("dik"), []);
});

test("발췌 가장자리에서 서로게이트 쌍을 자르지 않는다", () => {
  for (const pad of ["", "a"]) {
    const body = `${pad}${"😀".repeat(40)}끝${pad}${"😀".repeat(80)}`;
    const [{ match }] = createSearcher([item("emoji", { body })], Fuse)("끝");
    assert.ok(match);
    assert.equal(match.text.slice(match.start, match.end), "끝");
    assert.ok(match.text.isWellFormed());
  }
});

test("보이는 속성 값과 대괄호가 든 링크 글자를 색인한다", () => {
  assert.equal(
    toSearchText(
      [
        '<Complexity time="O(N log N)" space="O(N)" />',
        '## [<Rank rank="Gold" level = "G3" />] 점프',
        "| [4207 [swat]치킨배달](https://jungol.co.kr/problem/4207) |",
      ].join("\n"),
    ),
    "O(N log N) O(N) [G3] 점프 4207 [swat]치킨배달",
  );
});
