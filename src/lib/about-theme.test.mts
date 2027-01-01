import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { contrastRatio } from "./accessible-color.ts";

const css = fs.readFileSync(new URL("../app/styles/about.css", import.meta.url), "utf8");

function palette(selector: string) {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, selector);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
}

test("소개 페이지의 색은 두 테마에서 글자 대비 4.5:1 이상이다", () => {
  for (const selector of ["html:has(.about-sky)", "html.dark:has(.about-sky)"]) {
    const colors = palette(selector);
    for (const background of ["background", "card", "muted"]) {
      for (const text of ["foreground", "muted-foreground", "accent-brand"]) {
        const ratio = contrastRatio(colors[text], colors[background]);
        assert.ok(ratio >= 4.5, `${selector} ${text} on ${background}: ${ratio.toFixed(2)}`);
      }
    }
    assert.ok(contrastRatio(colors["accent-brand-fg"], colors["accent-brand"]) >= 4.5, `${selector} accent-brand-fg`);
  }
});
