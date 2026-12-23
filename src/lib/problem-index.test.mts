import assert from "node:assert/strict";
import test from "node:test";
import {
  collectProblems,
  filterProblems,
  formatProblemTag,
  getProblemFacets,
  getVisibleTags,
  parseProblemFilters,
  PRIMARY_TAG_COUNT,
  problemTagHref,
  serializeProblemFilters,
} from "./problem-index.ts";

const card = (title: string, tags: string, platform = "AtCoder", link = `https://x.test/${title}`) =>
  `<ProblemMeta platform="${platform}" title="${title}" tags="${tags}" link="${link}" />`;

const posts = [
  { slug: "old", meta: { title: "Old", date: "2026-01-01" }, content: card("Shared", "dp", "AtCoder", "https://x.test/s") },
  {
    slug: "new",
    meta: { title: "New", date: "2026-02-01" },
    content: [
      card("Zeta", "segment_tree, dp"),
      card("Shared", "dp", "AtCoder", "https://x.test/s"),
      card("Alpha", "BCC, unionfind", "LeetCode"),
      card("Zeta", "segment_tree, dp"),
      "```mdx",
      card("Fenced", "dp"),
      "```",
    ].join("\n"),
  },
  { slug: "draft", meta: { title: "Draft", date: "2026-03-01", draft: true }, content: card("Hidden", "dp") },
  { slug: "empty", meta: { title: "Empty", date: "2026-03-01" } },
];
const problems = collectProblems(posts);
const none = { platform: null, tag: null, q: "" };
const titles = (list: typeof problems) => list.map((p) => p.title);

test("collects newest post first in document order, skipping drafts and identical cards", () => {
  assert.deepEqual(problems.map((p) => `${p.slug}:${p.title}`), [
    "new:Zeta",
    "new:Shared",
    "new:Alpha",
    "old:Shared",
  ]);
  assert.equal(problems[0].postTitle, "New");
  assert.equal(problems[0].date, "2026-02-01");
  assert.equal(problems[0].anchor, "zeta");
});

test("filters by platform, tag and text over title and readable tags", () => {
  assert.deepEqual(titles(filterProblems(problems, { ...none, platform: "LeetCode" })), ["Alpha"]);
  assert.deepEqual(titles(filterProblems(problems, { ...none, tag: "union_find" })), ["Alpha"]);
  assert.deepEqual(titles(filterProblems(problems, { ...none, q: "  SEGMENT tree " })), ["Zeta"]);
  assert.deepEqual(titles(filterProblems(problems, { ...none, q: "segment_tree" })), ["Zeta"]);
  assert.deepEqual(titles(filterProblems(problems, { ...none, q: "bcc" })), ["Alpha"]);
  assert.deepEqual(filterProblems(problems, { platform: "LeetCode", tag: "dp", q: "" }), []);
});

test("facet counts match what each button would show and order stays by overall frequency", () => {
  const facets = getProblemFacets(problems, { ...none, platform: "AtCoder" });
  assert.deepEqual(facets.platforms, [
    { value: "AtCoder", count: 3 },
    { value: "LeetCode", count: 1 },
  ]);
  assert.equal(facets.allTags, 3);
  assert.deepEqual(facets.tags, [
    { value: "dp", count: 3 },
    { value: "segment_tree", count: 1 },
  ]);
  assert.deepEqual(getProblemFacets(problems, { ...none, platform: "AtCoder", tag: "BCC" }).tags[1], {
    value: "BCC",
    count: 0,
  });
});

test("frequent tags come first and a selected rare tag stays visible", () => {
  const many = Array.from({ length: PRIMARY_TAG_COUNT + 3 }, (_, i) => ({ value: `t${i}`, count: 20 - i }));
  const rare = many.at(-1)!.value;
  assert.equal(getVisibleTags(many, null, false).length, PRIMARY_TAG_COUNT);
  assert.equal(getVisibleTags(many, rare, false).at(-1)?.value, rare);
  assert.equal(getVisibleTags(many, "t0", false).length, PRIMARY_TAG_COUNT);
  assert.equal(getVisibleTags(many, null, true).length, many.length);
});

test("URL parsing ignores unknown and hostile values", () => {
  assert.deepEqual(parseProblemFilters("?platform=AtCoder&tag=BCC&q=a+b", problems), {
    platform: "AtCoder",
    tag: "BCC",
    q: "a b",
  });
  for (const search of [
    "",
    "?platform=atcoder&tag=bcc",
    "?platform=__proto__&tag=constructor",
    "?platform=%3Cscript%3E&tag=%E0%A4%A",
    "?tag=&platform=",
  ]) {
    assert.deepEqual(parseProblemFilters(search, problems), none, search);
  }
  assert.equal(parseProblemFilters(`?q=${"a".repeat(5000)}`, problems).q.length, 100);
});

test("serialising drops empty filters, keeps other parameters and round-trips", () => {
  assert.equal(serializeProblemFilters("?platform=nope&tag=x&q=y", none), "");
  assert.equal(serializeProblemFilters("?utm=1", { ...none, tag: "dp" }), "?utm=1&tag=dp");
  const filters = { platform: "LeetCode", tag: "union_find", q: "a&b=#c 한글" };
  assert.deepEqual(parseProblemFilters(serializeProblemFilters("", filters), problems), filters);
});

test("tag labels and links", () => {
  assert.equal(formatProblemTag("segment_tree"), "segment tree");
  assert.equal(formatProblemTag("BCC"), "BCC");
  assert.equal(problemTagHref("0-1 BFS"), "/problems?tag=0-1%20BFS");
  assert.equal(problemTagHref("mo's"), "/problems?tag=mo's");
});

test("text search applies NFKC to both sides", () => {
  const [wide] = collectProblems([
    { slug: "w", meta: { title: "W", date: "2026-01-01" }, content: card("Ｓｕｍ ① 한글", "dp") },
  ]);
  for (const q of ["sum", "1", "한글".normalize("NFD"), "ｄｐ"]) {
    assert.equal(filterProblems([wide], { ...none, q }).length, 1, q);
  }
});

test("posts sharing a date are ordered by slug regardless of input order", () => {
  const same = ["b", "c", "a"].map((slug) => ({ slug, meta: { title: slug, date: "2026-01-01" }, content: card(slug, "dp") }));
  assert.deepEqual(collectProblems(same).map((p) => p.slug), ["a", "b", "c"]);
});
