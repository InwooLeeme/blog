import assert from "node:assert/strict";
import test from "node:test";
import { getAllPosts } from "./posts.ts";
import { collectProblems } from "./problem-index.ts";
import { extractProblems } from "./problems.ts";

// frontmatter 에 문제 목록을 적어 둔 글과 글에 적힌 문제 수.
// 앞으로 쓰는 글의 발행이 이 검사에 막히지 않도록 여기 적은 글만 본다(anchor 는 check-problem-anchors 가 모두 본다).
const EXPECTED: Record<string, number> = {
  jungol_20261019: 7,
  jungol_20261027: 12,
  jungol_20261029: 14,
  boj_20251130: 8,
  boj_20251204_18263: 1,
  boj_20251205: 4,
  boj_20251213_20294: 1,
  boj_20251213_34295: 1,
  boj_20251215_33928: 1,
  boj_20251216_6786: 1,
  boj_20251221_1974: 1,
  boj_20251222_20860: 1,
  boj_20251229_29592: 1,
  boj_20260120_27958: 1,
};

const posts = getAllPosts();
const listed = posts.filter((post) => post.slug in EXPECTED);

test("JUNGOL·BOJ 글의 문제 수가 글에 적힌 수와 맞고 모아보기에 모두 실린다", () => {
  assert.equal(listed.length, Object.keys(EXPECTED).length);
  const all = collectProblems(posts);
  for (const post of listed) {
    assert.equal(post.meta.problems?.length, EXPECTED[post.slug], post.slug);
    assert.equal(all.filter((p) => p.slug === post.slug).length, EXPECTED[post.slug], post.slug);
    const stated = post.meta.title.match(/(\d+)문제 풀이/)?.[1];
    if (stated) assert.equal(EXPECTED[post.slug], Number(stated), post.slug);
  }
  assert.equal(posts.find((p) => p.slug === "boj_archive")?.meta.problems, undefined);
});

test("링크는 글에 적힌 주소만, 태그는 풀이 카드가 쓰는 이름만 쓴다", () => {
  const known = new Set(posts.flatMap((p) => extractProblems(p.content ?? "").flatMap((c) => c.tags)));
  for (const post of listed) {
    for (const { link, tags = [] } of post.meta.problems!) {
      if (link) assert.ok(post.content!.includes(link), `${post.slug}: ${link}`);
      for (const tag of tags) assert.ok(known.has(tag), `${post.slug}: ${tag}`);
    }
  }
});
