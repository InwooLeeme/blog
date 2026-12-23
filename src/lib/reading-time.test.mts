import assert from "node:assert/strict";
import test from "node:test";
import { estimateReadingMinutes } from "./reading-time.ts";

const hangul = (n: number) => "가".repeat(n);
const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");

test("한글은 분당 500자, 그 밖의 단어는 분당 200개로 센다", () => {
  assert.equal(estimateReadingMinutes(hangul(5000)), 10);
  assert.equal(estimateReadingMinutes(words(2000)), 10);
  assert.equal(estimateReadingMinutes(`${hangul(2500)} ${words(1000)}`), 10);
});

test("아무리 짧아도 1분이다", () => {
  assert.equal(estimateReadingMinutes(""), 1);
  assert.equal(estimateReadingMinutes("구현"), 1);
});

test("태그, import, URL, 이미지, 수식은 본문으로 세지 않는다", () => {
  const noise = [
    'import Chart from "./chart"',
    '<ProblemMeta platform = "AtCoder" link = "https://atcoder.jp/a" title = "A - Title" />',
    '<span style={{ color: "#ec9a00" }}></span><br/ >',
    "![백준 프로필 이미지 설명](/a.png)",
    "https://example.com/very/long/path",
    "$dp[i][j] = x + y$",
    "$$\n\\sum_{i=1}^{n} a_i\n$$",
    "{/* 주석 */}",
    "<!-- 주석 -->",
  ].join("\n");
  assert.equal(estimateReadingMinutes(Array(200).fill(noise).join("\n")), 1);
});

test("링크 글자와 태그 사이의 글은 센다", () => {
  assert.equal(estimateReadingMinutes(`[${hangul(2500)}](https://a.b/c)\n<Callout type="info">\n${hangul(2500)}\n</Callout>`), 10);
});

test("코드 블록은 빈 줄을 뺀 줄 수로 분당 40줄을 읽는다고 본다", () => {
  const block = "```cpp showLineNumbers\n" + "int a = b + c; // $x\n\n".repeat(200) + "```";
  assert.equal(estimateReadingMinutes(block), 5);
  assert.equal(estimateReadingMinutes(`${block}\n\n${hangul(2500)}`), 10);
});
