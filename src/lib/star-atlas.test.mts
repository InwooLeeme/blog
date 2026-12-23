import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import type { PostItem } from "./posts.ts";
import { ATLAS_HEIGHT, ATLAS_WIDTH, buildStarAtlas, hashUnit } from "./star-atlas.ts";

function post(slug: string, date: string, extra: Partial<PostItem["meta"]> = {}): PostItem {
  return { slug, meta: { title: slug, date, ...extra } };
}

const posts = [
  post("c", "2026-03-01", { series: "B", kind: "solve-log" }),
  post("a", "2026-01-01", { series: "A", kind: "solve-log" }),
  post("b", "2026-02-01", { series: "A", kind: "solve-log" }),
  post("d", "2026-04-01"),
  post("e", "2026-05-01", { series: "B", kind: "solve-log" }),
];

test("buildStarAtlas: 오래된 글이 왼쪽, 최신 글이 오른쪽에 놓인다", () => {
  const atlas = buildStarAtlas(posts);
  assert.deepEqual(atlas.stars.map((s) => s.slug), ["a", "b", "c", "d", "e"]);
  for (let i = 1; i < atlas.stars.length; i++) {
    assert.ok(atlas.stars[i].x > atlas.stars[i - 1].x);
  }
  assert.equal(atlas.latest?.slug, "e");
  assert.equal(atlas.epoch, "2026.01 — 2026.05");
});

test("buildStarAtlas: 시리즈마다 별자리를 만들고 발행 순서대로 잇는다", () => {
  const atlas = buildStarAtlas(posts);
  assert.deepEqual(atlas.constellations.map((c) => c.name), ["A", "B"]);
  assert.deepEqual(atlas.constellations.map((c) => c.firstSlug), ["a", "c"]);
  const b = atlas.constellations[1];
  const byslug = new Map(atlas.stars.map((s) => [s.slug, s]));
  assert.deepEqual(b.points, [
    [byslug.get("c")!.x, byslug.get("c")!.y],
    [byslug.get("e")!.x, byslug.get("e")!.y],
  ]);
});

test("buildStarAtlas: 종류가 없는 글은 아티클로 보고 밝은 별로 그린다", () => {
  const atlas = buildStarAtlas(posts);
  assert.deepEqual(atlas.stars.filter((s) => s.bright).map((s) => s.slug), ["d"]);
});

test("buildStarAtlas: 모든 별이 그림 안에 있고, 같은 입력이면 같은 하늘이 나온다", () => {
  const first = buildStarAtlas(posts);
  const second = buildStarAtlas(posts.slice().reverse());
  assert.deepEqual(first, second);
  for (const s of first.stars) {
    assert.ok(s.x >= 0 && s.x <= ATLAS_WIDTH);
    assert.ok(s.y >= 0 && s.y <= ATLAS_HEIGHT);
  }
});

test("buildStarAtlas: 달 눈금은 겹치지 않게 간격을 둔다", () => {
  const atlas = buildStarAtlas(posts);
  assert.ok(atlas.ticks.length > 0);
  for (let i = 1; i < atlas.ticks.length; i++) {
    assert.ok(atlas.ticks[i].x - atlas.ticks[i - 1].x >= 96);
  }
});

test("buildStarAtlas: 글이 없으면 배경 별만 남는다", () => {
  const atlas = buildStarAtlas([]);
  assert.equal(atlas.stars.length, 0);
  assert.equal(atlas.latest, null);
  assert.equal(atlas.epoch, null);
  assert.ok(atlas.background.length > 0);
});

test("hashUnit: 0 이상 1 미만이고 결정적이다", () => {
  for (const key of ["", "a", "aws_saa_day_001"]) {
    const v = hashUnit(key);
    assert.ok(v >= 0 && v < 1);
    assert.equal(v, hashUnit(key));
  }
});

test("성도 CSS의 화면 비율이 SVG 좌표계와 같아 별이 잘리지 않는다", () => {
  const css = fs.readFileSync(new URL("../app/styles/star-atlas.css", import.meta.url), "utf8");
  assert.ok(css.includes(`aspect-ratio: ${ATLAS_WIDTH} / ${ATLAS_HEIGHT};`));
});
