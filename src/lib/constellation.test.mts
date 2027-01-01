import assert from "node:assert/strict";
import test from "node:test";
import { buildSky, morphStar, readingLine, sceneTransition, storyPosition } from "./constellation.ts";

test("buildSky: 다섯 장면이 같은 수의 별을 쓰고 선은 도형의 별만 잇는다", () => {
  const { constellations, stars, dust } = buildSky();
  assert.equal(constellations.length, 5);
  assert.equal(dust.length, 150);
  for (const c of constellations) {
    assert.equal(c.points.length, stars.length);
    assert.ok(c.lines.some((l) => l.red));
    for (const line of c.lines) assert.ok(line.stars.every((i) => i < c.shapeStars));
    const shapePositions = c.points.slice(0, c.shapeStars).map((p) => p.map((v) => v.toFixed(3)).join());
    assert.equal(new Set(shapePositions).size, c.shapeStars, "같은 자리의 별은 합친다");
  }
});

test("morphStar: 처음과 끝은 두 도형의 자리와 같다", () => {
  assert.deepEqual(morphStar([0.5, 0], [0, 0.5], 0, 3), [0.5, 0]);
  const end = morphStar([0.5, 0], [0, 0.5], 1, 8);
  assert.ok(Math.abs(end[0]) < 1e-9 && Math.abs(end[1] - 0.5) < 1e-9);
});

test("readingLine: 헤더 아래 남은 높이를 기준으로 한다", () => {
  assert.equal(readingLine(857, 57, false), 457);
  assert.equal(readingLine(1057, 57, true), 747);
});

test("storyPosition: 장면 가운데 사이를 비례로 나누고 양끝에서 멈춘다", () => {
  const middles = [100, 200, 400];
  assert.equal(storyPosition(0, middles), 0);
  assert.equal(storyPosition(150, middles), 0.5);
  assert.equal(storyPosition(300, middles), 1.5);
  assert.equal(storyPosition(999, middles), 2);
  assert.equal(storyPosition(999, []), 0);
});

test("sceneTransition: 장면 근처에서는 머물고 마지막 장면을 넘지 않는다", () => {
  assert.deepEqual(sceneTransition(0.2, 5), { from: 0, progress: 0 });
  assert.deepEqual(sceneTransition(1.8, 5), { from: 1, progress: 1 });
  assert.deepEqual(sceneTransition(4, 5), { from: 3, progress: 1 });
});
