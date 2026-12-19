import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { HANGUL_FIRST, HANGUL_LAST, parseFontFaces } from "./font-css.mjs";

const css = readFileSync(new URL("../src/app/styles/pretendard.css", import.meta.url), "utf8");
const faces = parseFontFaces(css);

for (const weight of [400, 700]) {
  const own = faces.filter((face) => face.weight === weight);
  const core = own.filter((face) => face.file.endsWith("-hangul-core"));
  const blocks = own.filter((face) => /-hangul-\d+$/.test(face.file));

  test(`폰트 CSS ${weight}: 한글 core는 하나이고 블록들보다 뒤에 선언된다(먼저 찾게)`, () => {
    assert.equal(core.length, 1);
    const coreIndex = own.indexOf(core[0]);
    for (const block of blocks) assert.ok(own.indexOf(block) < coreIndex, block.file);
  });

  test(`폰트 CSS ${weight}: 한글 블록은 범위 한 줄씩이고 겹치지 않으며 한글 전체를 덮는다`, () => {
    const sorted = blocks.map((b) => b.ranges).sort((a, b) => a[0][0] - b[0][0]);
    for (const ranges of sorted) assert.equal(ranges.length, 1);
    assert.equal(sorted[0][0][0], HANGUL_FIRST);
    assert.equal(sorted.at(-1)[0][1], HANGUL_LAST);
    for (let i = 1; i < sorted.length; i++) assert.equal(sorted[i][0][0], sorted[i - 1][0][1] + 1);
  });

  test(`폰트 CSS ${weight}: 한글 외 묶음은 한글 범위와 겹치지 않는다`, () => {
    const others = own.filter((face) => !face.file.includes("-hangul-"));
    for (const face of others) {
      const overlaps = face.ranges.some(([lo, hi]) => lo <= HANGUL_LAST && hi >= HANGUL_FIRST);
      assert.ok(!overlaps, face.file);
    }
  });
}
