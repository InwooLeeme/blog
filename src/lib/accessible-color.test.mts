import assert from "node:assert/strict";
import test from "node:test";
import { bundledThemes } from "shiki/themes";
import { contrastRatio, ensureContrast, withAccessibleTokens } from "./accessible-color.ts";

test("contrastRatio: 흑백 21:1, 같은 색 1:1", () => {
  assert.equal(Math.round(contrastRatio("#000000", "#ffffff")), 21);
  assert.equal(contrastRatio("#4078f2", "#4078f2"), 1);
});

test("ensureContrast: 이미 충분하면 그대로 둔다", () => {
  assert.equal(ensureContrast("#383a42", "#fafafa"), "#383a42");
});

test("ensureContrast: 밝은 배경에서는 어둡게, 어두운 배경에서는 밝게 옮겨 4.5:1을 넘긴다", () => {
  const onLight = ensureContrast("#4078f2", "#fafafa");
  assert.ok(contrastRatio(onLight, "#fafafa") >= 4.5);
  assert.ok(contrastRatio(onLight, "#000000") < contrastRatio("#4078f2", "#000000"), "더 어두워져야 함");

  const onDark = ensureContrast("#e06c75", "#282c34");
  assert.ok(contrastRatio(onDark, "#282c34") >= 4.5);
});

test("ensureContrast: 알파 값은 유지한다", () => {
  assert.match(ensureContrast("#a0a1a7cc", "#fafafa"), /cc$/);
});

const themes = await Promise.all([bundledThemes["one-light"](), bundledThemes["one-dark-pro"]()]);

for (const { default: theme } of themes) {
  test(`withAccessibleTokens(${theme.name}): 모든 토큰 색이 배경 대비 4.5:1 이상`, () => {
    const fixed = withAccessibleTokens(theme);
    const background = fixed.colors!["editor.background"];
    const colors = [
      fixed.colors!["editor.foreground"],
      ...fixed.tokenColors!.map((rule) => rule.settings?.foreground).filter((c): c is string => !!c?.startsWith("#")),
    ];
    for (const color of colors) {
      assert.ok(contrastRatio(color.slice(0, 7), background) >= 4.5, `${color} on ${background}`);
    }
    // 원본 테마는 바꾸지 않는다
    assert.notDeepEqual(fixed.tokenColors, theme.tokenColors);
  });
}
