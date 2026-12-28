import assert from "node:assert/strict";
import test from "node:test";
import { getAllPosts } from "./posts.ts";
import { collectProblems } from "./problem-index.ts";
import { extractProblems } from "./problems.ts";

const posts = getAllPosts();
const listed = posts.filter((post) => post.meta.problems);

test("JUNGOL·BOJ 풀이 글은 문제 목록이 있고, 풀이가 아닌 기록 글은 없다", () => {
  for (const post of posts.filter((p) => /^(jungol_|boj_\d)/.test(p.slug))) {
    assert.ok(post.meta.problems?.length, post.slug);
  }
  assert.equal(posts.find((p) => p.slug === "boj_archive")?.meta.problems, undefined);
});

test("문제 수가 글에 적힌 문제 수와 맞는다", () => {
  for (const post of listed) {
    // 번호를 붙인 "## 1." 제목이 있으면 그 수, 없으면 한 문제 글이다.
    const numbered = post.content!.match(/^## \d+\. /gm)?.length ?? 1;
    assert.equal(post.meta.problems!.length, numbered, post.slug);
    const stated = post.meta.title.match(/(\d+)문제 풀이/)?.[1];
    if (stated) assert.equal(post.meta.problems!.length, Number(stated), post.slug);
  }
});

test("링크는 글에 적힌 주소만 쓴다", () => {
  for (const post of listed) {
    for (const { link } of post.meta.problems!) {
      if (link) assert.ok(post.content!.includes(link), `${post.slug}: ${link}`);
    }
  }
});

test("태그는 풀이 카드가 이미 쓰는 이름이고, 모아보기에 모두 실린다", () => {
  const known = new Set(posts.flatMap((p) => extractProblems(p.content ?? "").flatMap((c) => c.tags)));
  for (const post of listed) {
    for (const tag of post.meta.problems!.flatMap((problem) => problem.tags ?? [])) {
      assert.ok(known.has(tag), `${post.slug}: ${tag}`);
    }
  }
  const all = collectProblems(posts);
  for (const post of listed) {
    assert.equal(all.filter((p) => p.slug === post.slug).length, post.meta.problems!.length, post.slug);
  }
});
