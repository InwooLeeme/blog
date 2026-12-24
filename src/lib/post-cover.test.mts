import assert from "node:assert/strict";
import test from "node:test";
import { getCoverHue, renderCoverSvg } from "./post-cover.ts";
import { hasOwnCover } from "./post-display.ts";
import { getAllPosts } from "./posts.ts";

test("표지는 같은 글이면 같고 글마다 다르다", () => {
  const slugs = getAllPosts().map((post) => post.slug);
  assert.equal(renderCoverSvg(slugs[0]), renderCoverSvg(slugs[0]));
  assert.equal(new Set(slugs.map(renderCoverSvg)).size, slugs.length);
});

test("표지에 slug가 그대로 들어가지 않고 숫자가 깨지지 않는다", () => {
  const svg = renderCoverSvg('"><script>alert(1)</script>');
  assert.ok(!svg.includes("script"));
  assert.ok(!/NaN|undefined|Infinity/.test(svg));
});

test("시리즈마다 표지 색이 다르다", () => {
  const hues = ["AtCoder Weekday Contest", "BOJ 풀이 로그", "LeetCode Day", "AWS SAA", "JUNGOL 풀이 로그"].map(
    (series) => getCoverHue({ series }),
  );
  assert.equal(new Set([...hues, getCoverHue({})]).size, hues.length + 1);
  assert.equal(getCoverHue({ series: "새 시리즈" }), getCoverHue({}));
});

test("여러 글이 함께 쓰는 그림은 글의 표지로 치지 않는다", () => {
  assert.equal(hasOwnCover({ cover: "/Atcoder_Thumbnail.png" }), false);
  assert.equal(hasOwnCover({ cover: "/nextjs_dynamic_params_cover.png" }), true);
  assert.equal(hasOwnCover({ cover: "" }), false);
  assert.equal(hasOwnCover({}), false);
});
