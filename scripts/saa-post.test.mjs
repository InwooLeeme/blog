import assert from "node:assert/strict";
import test from "node:test";
import { buildSaaPost, nextSaaNumber, saaSlug, saaTags } from "./saa-post.mjs";

test("nextSaaNumber: 기존 회차 중 가장 큰 번호 다음을 쓰고, 다른 글은 무시한다", () => {
  assert.equal(nextSaaNumber([]), 1);
  assert.equal(nextSaaNumber(["aws_saa_day_001.mdx", "aws_saa_day_003.mdx", "bfs_dfs.mdx", "aws_saa_day_002.md"]), 4);
});

test("saaSlug: 시리즈 정렬을 위해 3자리로 맞춘다", () => {
  assert.equal(saaSlug(2), "aws_saa_day_002");
  assert.equal(saaSlug(120), "aws_saa_day_120");
});

test("saaTags: AWS·SAA를 앞에 두고 공백·중복을 정리한다", () => {
  assert.deepEqual(saaTags(" ELB, ASG ,, AWS "), ["AWS", "SAA", "ELB", "ASG"]);
});

test("buildSaaPost: 시리즈·draft·제목 형식을 지키고, 섹션 정보가 없으면 TODO를 남긴다", () => {
  const post = buildSaaPost({ number: 2, date: "2026-12-20", subtitle: "ELB", studied: "8", reviewed: "", tags: ["AWS", "SAA", "ELB"] });
  assert.match(post, /^title: "AWS SAA Day 002: ELB"$/m);
  assert.match(post, /^series: "AWS SAA"$/m);
  assert.match(post, /^draft: true$/m);
  assert.match(post, /^tags: \[AWS, SAA, ELB\]$/m);
  assert.match(post, /섹션 8을 들었다\./);
  assert.match(buildSaaPost({ number: 3, date: "d", subtitle: "s", studied: "", reviewed: "", tags: [] }), /TODO: 공부한 범위/);
});
