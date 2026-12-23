import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { SUMMARY_TODO, hasSummaryTodo, officialSpelling } from "./post-draft.mjs";

test("officialSpelling: AtCoder 표기를 맞춘다", () => {
  assert.equal(officialSpelling("Atcoder Weekday Contest 077"), "AtCoder Weekday Contest 077");
  assert.equal(officialSpelling("BOJ 1000"), "BOJ 1000");
});

test("hasSummaryTodo: 요약을 채우지 않은 초안만 걸러낸다", () => {
  assert.equal(hasSummaryTodo(`---\nsummary: "${SUMMARY_TODO}"\n---`), true);
  assert.equal(hasSummaryTodo('---\nsummary: "그리디 2문제를 푼다."\n---\n\nTODO'), false);
});

test("발행 글의 제목은 AtCoder 표기를 쓴다", () => {
  const dir = new URL("../content/posts/", import.meta.url);
  const wrong = fs.readdirSync(dir).filter((file) => /^title:.*Atcoder/m.test(fs.readFileSync(new URL(file, dir), "utf8")));
  assert.deepEqual(wrong, []);
});
