import assert from "node:assert/strict";
import test from "node:test";
import type { PostItem } from "./posts.ts";
import { buildStarAtlas } from "./star-atlas.ts";
import { circlesPath, escapeXml, renderStarAtlasSvg } from "./star-atlas-svg.ts";

function post(slug: string, date: string, extra: Partial<PostItem["meta"]> = {}): PostItem {
  return { slug, meta: { title: slug, date, ...extra } };
}

const posts = [
  post("a", "2026-01-01", { series: "A", kind: "solve-log", title: 'x < y & "z"' }),
  post("b", "2026-02-01", { series: "A", kind: "solve-log" }),
  post("c", "2026-03-01"),
];

test("renderStarAtlasSvg: 글마다 링크 하나, 탭 순서에서는 빠진다", () => {
  const svg = renderStarAtlasSvg(buildStarAtlas(posts));
  const links = svg.match(/<a [^>]*>/g) ?? [];
  assert.equal(links.length, 3);
  for (const link of links) assert.match(link, /tabindex="-1"/);
  assert.match(svg, /href="\/blog\/c"/);
  assert.match(svg, /^<svg [^>]*aria-hidden="true"/);
});

test("renderStarAtlasSvg: 제목의 특수 문자를 이스케이프한다", () => {
  const svg = renderStarAtlasSvg(buildStarAtlas(posts));
  assert.ok(svg.includes("x &lt; y &amp; &quot;z&quot;"));
  assert.ok(!svg.includes('x < y'));
});

test("renderStarAtlasSvg: 긴 제목은 말줄임표로 줄인다", () => {
  const long = "가".repeat(40);
  const svg = renderStarAtlasSvg(buildStarAtlas([post("long", "2026-01-01", { title: long })]));
  assert.ok(svg.includes(`${"가".repeat(29)}…`));
  assert.ok(!svg.includes(long));
});

test("renderStarAtlasSvg: 글이 없어도 SVG를 그린다", () => {
  const svg = renderStarAtlasSvg(buildStarAtlas([]));
  assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
  assert.ok(!svg.includes("<a "));
});

test("escapeXml, circlesPath", () => {
  assert.equal(escapeXml(`<a href="x">&</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
  assert.equal(circlesPath([{ x: 10, y: 5, r: 2 }]), "M8 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0");
});
