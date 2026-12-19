import assert from "node:assert/strict";
import test from "node:test";
import { nextTransitionState } from "./page-transition.ts";

test("nextTransitionState: 첫 진입 경로에서는 애니메이션을 끈 채로 둔다", () => {
  const state = { firstPath: "/", navigated: false };
  assert.equal(nextTransitionState(state, "/"), state);
});

test("nextTransitionState: 다른 경로로 이동하면 켜고, 첫 경로로 돌아와도 유지한다", () => {
  const moved = nextTransitionState({ firstPath: "/", navigated: false }, "/blog");
  assert.deepEqual(moved, { firstPath: "/", navigated: true });
  assert.equal(nextTransitionState(moved, "/"), moved);
});
