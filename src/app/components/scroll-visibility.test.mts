import assert from "node:assert/strict";
import test from "node:test";
import { nextFloatingVisible, nextHeaderScrolled } from "./scroll-visibility.ts";

test("nextHeaderScrolled: preserves the 40px on and 16px off hysteresis", () => {
  assert.equal(nextHeaderScrolled(false, 40), false);
  assert.equal(nextHeaderScrolled(false, 41), true);
  assert.equal(nextHeaderScrolled(true, 16), true);
  assert.equal(nextHeaderScrolled(true, 15), false);
});

test("nextFloatingVisible: uses the near-top value at or above the threshold", () => {
  const options = { threshold: 400, nearTop: false };
  assert.deepEqual(nextFloatingVisible({ visible: true, lastY: 900 }, 400, options), { visible: false, lastY: 400 });
  assert.deepEqual(nextFloatingVisible({ visible: false, lastY: 0 }, 100, { threshold: 120, nearTop: true }), { visible: true, lastY: 100 });
});

test("nextFloatingVisible: hides while scrolling down and shows while scrolling up", () => {
  const options = { threshold: 400, nearTop: false };
  assert.deepEqual(nextFloatingVisible({ visible: true, lastY: 1000 }, 1100, options), { visible: false, lastY: 1100 });
  assert.deepEqual(nextFloatingVisible({ visible: false, lastY: 1100 }, 1050, options), { visible: true, lastY: 1050 });
});

test("nextFloatingVisible: ignores movements smaller than minDelta and keeps the anchor", () => {
  const options = { threshold: 400, nearTop: false };
  const state = { visible: true, lastY: 1000 };
  assert.equal(nextFloatingVisible(state, 1005, options), state);
  // 작은 움직임이 쌓여 minDelta를 넘으면 그때 반영한다.
  assert.deepEqual(nextFloatingVisible(state, 1009, options), { visible: false, lastY: 1009 });
});
