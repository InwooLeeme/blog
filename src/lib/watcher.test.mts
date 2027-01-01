import assert from "node:assert/strict";
import test from "node:test";
import {
  PARTS,
  distanceToPolyline,
  forEachDot,
  insidePolygon,
  layoutEndScene,
  nearestEdge,
  partBox,
  ridgeHeight,
  smoothClosed,
  windStrength,
  type Point,
} from "./watcher.ts";

const square: Point[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

test("insidePolygon: 안과 밖을 가른다", () => {
  assert.equal(insidePolygon(square, 0.5, 0.5), true);
  assert.equal(insidePolygon(square, 1.5, 0.5), false);
});

test("nearestEdge, distanceToPolyline: 가장 가까운 선까지의 거리", () => {
  const [distance, dx, dy] = nearestEdge(square, 0.5, 0.1);
  assert.ok(Math.abs(distance - 0.1) < 1e-9);
  assert.ok(Math.abs(dx) < 1e-9 && Math.abs(dy + 1) < 1e-9);
  assert.equal(distanceToPolyline([[0, 0], [1, 0]], 2, 0), 1);
});

test("smoothClosed: 원래 점을 지난다", () => {
  const smooth = smoothClosed(square, 4);
  assert.equal(smooth.length, 16);
  square.forEach((point, i) => assert.deepEqual(smooth[i * 4], point));
});

test("PARTS: 몸통은 좌우 대칭이고 모든 부위의 상자가 외곽선을 담는다", () => {
  const xs = PARTS.torso.polygon.map((p) => p[0]);
  assert.ok(Math.abs(Math.min(...xs) + Math.max(...xs)) < 0.01);
  for (const part of Object.values(PARTS)) {
    const [x, y, w, h] = partBox(part);
    assert.ok(part.polygon.every(([px, py]) => px > x && px < x + w && py > y && py < y + h));
  }
});

test("windStrength: 방향이 바뀌지 않는 범위에 머문다", () => {
  for (let t = 0; t < 60; t += 0.7) {
    const strength = windStrength(t * 31, t);
    assert.ok(strength > -0.05 && strength < 1.4);
  }
});

test("layoutEndScene: 언덕은 글 위, 좁은 화면은 더 작게", () => {
  const wide = layoutEndScene(1280, 800, 600);
  assert.equal(wide.ground, 556);
  assert.equal(wide.x, 640);
  assert.equal(wide.unit, 215);
  const narrow = layoutEndScene(390, 720, 500);
  assert.equal(narrow.ground, 466);
  assert.equal(narrow.unit, 150);
  assert.ok(Math.abs(ridgeHeight(wide.x, wide) - wide.ground) < 12);
});

test("forEachDot: 시작점부터 간격을 두고 곡선 위를 지난다", () => {
  const dots: Point[] = [];
  forEachDot([0, 0], [5, 0], [10, 0], 2.5, (x, y) => dots.push([x, y]));
  assert.deepEqual(dots, [[0, 0], [2.5, 0], [5, 0], [7.5, 0], [10, 0]]);
});
