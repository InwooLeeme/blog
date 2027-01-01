import assert from "node:assert/strict";
import test from "node:test";
import { POINT_STRIDE, composeHolePoints, cssRgbToUnit, placeBlackHole, thinRays, traceBlackHole } from "./black-hole.ts";
import { createRandom } from "./random.ts";

const rays = traceBlackHole(0.5);

test("traceBlackHole: 원반과 만난 점만, 같은 입력이면 같은 결과를 낸다", () => {
  assert.ok(rays.length > 0);
  assert.equal(rays.length % POINT_STRIDE, 0);
  for (let i = 0; i < rays.length; i += POINT_STRIDE) {
    assert.ok(rays[i + 2] > 2.89 && rays[i + 2] < 10.51, "원반 반지름 범위");
    assert.ok(rays[i + 4] >= 0 && rays[i + 4] <= 1.5, "밝기 범위");
  }
  assert.deepEqual(traceBlackHole(0.5), rays);
});

test("placeBlackHole: 620px를 기준으로 배치가 바뀐다", () => {
  assert.deepEqual(placeBlackHole(390, 700), [195, 280, 390 / 17]);
  assert.deepEqual(placeBlackHole(1280, 800), [1280 * 0.55, 336, 1280 / 22]);
});

test("composeHolePoints: 광선의 y만 뒤집고, 블랙홀 밖에 배경 별을 붙인다", () => {
  const view = placeBlackHole(1280, 800);
  const points = composeHolePoints(rays, 1280, 800, view, 260, createRandom(7));
  assert.equal(points[0], rays[0]);
  assert.equal(points[1], -rays[1]);
  assert.equal(rays[1], traceBlackHole(0.5)[1], "원본은 그대로");
  assert.ok(points.length > rays.length);
  for (let i = rays.length; i < points.length; i += POINT_STRIDE) {
    assert.equal(points[i + 2], -1);
    const dx = (points[i] - view[0]) / view[2] / 9;
    const dy = (points[i + 1] - view[1]) / view[2] / 4;
    assert.ok(Math.hypot(dx, dy) >= 0.999);
  }
});

test("cssRgbToUnit: 계산된 색을 0~1 값으로 바꾼다", () => {
  assert.deepEqual(cssRgbToUnit("rgb(255, 0, 51)"), [1, 0, 0.2]);
});

test("thinRays: 점 단위로 비율만큼 남기고 결과가 같다", () => {
  const thin = thinRays(rays, 0.42);
  assert.equal(thin.length % POINT_STRIDE, 0);
  const kept = thin.length / rays.length;
  assert.ok(kept > 0.3 && kept < 0.55, String(kept));
  assert.deepEqual(thinRays(rays, 0.42), thin);
  assert.equal(thinRays(rays, 1).length, rays.length);
});
