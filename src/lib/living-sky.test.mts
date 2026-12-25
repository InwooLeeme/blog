import assert from "node:assert/strict";
import test from "node:test";
import { lightAt } from "./living-sky.ts";

test("별은 발행 순서대로 켜지고 3초 안에 모두 켜진다", () => {
  const times = Array.from({ length: 53 }, (_, i) => lightAt(i, 53));
  assert.equal(times[0], 0);
  assert.ok(times.every((t, i) => i === 0 || t > times[i - 1]));
  assert.ok(times[52] < 3000);
  assert.equal(lightAt(0, 1), 0);
  assert.equal(lightAt(0, 0), 0);
});
