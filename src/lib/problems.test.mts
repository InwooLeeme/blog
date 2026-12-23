import assert from "node:assert/strict";
import test from "node:test";
import { getAllPosts } from "./posts.ts";
import { extractProblems, normalizeProblemTag, problemAnchor } from "./problems.ts";

test("속성 표기가 달라도 문서 순서대로 추출한다", () => {
  const mdx = `
<ProblemMeta platform = "LeetCode" link = "https://a.example/?x=1&y=2"
    title = "4Sum II" tags = "hash_map, unionfind, union_find"
/>

\`\`\`mdx
<ProblemMeta platform="AtCoder" title="코드블록 예시" link="#" />
\`\`\`

<ProblemMeta
  id={123}
  tags="bruteforce"
  link="https://b.example"
  title="D - Merchant on the Highway"
  platform="AtCoder"
/>`;

  assert.deepEqual(extractProblems(mdx), [
    {
      platform: "LeetCode",
      title: "4Sum II",
      tags: ["hash_map", "union_find"],
      link: "https://a.example/?x=1&y=2",
      anchor: "4sum-ii",
    },
    {
      platform: "AtCoder",
      title: "D - Merchant on the Highway",
      tags: ["brute_force"],
      link: "https://b.example",
      anchor: "d---merchant-on-the-highway",
    },
  ]);
});

test("태그 표기만 합치고 다른 개념은 그대로 둔다", () => {
  assert.equal(normalizeProblemTag(" unionfind "), "union_find");
  assert.equal(normalizeProblemTag("bruteforce"), "brute_force");
  assert.equal(normalizeProblemTag("0-1 BFS"), "0-1 BFS");
});

test("앵커는 카드 제목의 기존 규칙을 따른다", () => {
  assert.equal(problemAnchor(" A - Mo's 알고리즘 (Hard) "), "a---mos-알고리즘-hard");
});

test("실제 글의 문제 카드를 모두 읽고 글 안에서 앵커가 겹치지 않는다", () => {
  const perPost = getAllPosts().map((post) => extractProblems(post.content));
  const all = perPost.flat();

  const cards = getAllPosts().reduce(
    (sum, post) => sum + (post.content.match(/<ProblemMeta\b/g)?.length ?? 0),
    0,
  );
  assert.equal(all.length, cards);
  assert.ok(all.every((p) => p.platform && p.link && p.anchor));
  assert.ok(all.every((p) => !p.tags.some((tag) => /^[A-H] - /.test(tag))));
  for (const problems of perPost) {
    assert.equal(new Set(problems.map((p) => p.anchor)).size, problems.length);
  }
});
