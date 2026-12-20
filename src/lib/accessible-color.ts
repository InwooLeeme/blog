/**
 * 글자색을 배경 대비 WCAG 기준(기본 4.5:1) 이상으로 맞춘다.
 * 색상(hue)과 채도는 두고 OKLCH 밝기만 배경 반대쪽으로 옮기므로, 테마나 브랜드 색의 느낌은 유지된다.
 */

type Rgb = [number, number, number];

function parseHex(hex: string): { rgb: Rgb; alpha: string } {
  const value = hex.replace("#", "");
  const full = value.length === 3 || value.length === 4 ? [...value].map((c) => c + c).join("") : value;
  const rgb = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255) as Rgb;
  return { rgb, alpha: full.length === 8 ? full.slice(6) : "" };
}

function toHex(rgb: Rgb, alpha = "") {
  return `#${rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, "0")).join("")}${alpha}`;
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

function luminance([r, g, b]: Rgb) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(foreground: string, background: string) {
  const a = luminance(parseHex(foreground).rgb);
  const b = luminance(parseHex(background).rgb);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function rgbToOklab([r, g, b]: Rgb): Rgb {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToRgb([L, a, b]: Rgb): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

/**
 * foreground가 background 대비 minRatio 이상이면 그대로, 아니면 밝기만 조금씩 옮겨 기준을 넘긴 색을 돌려준다.
 * 밝은 배경이면 어둡게, 어두운 배경이면 밝게 옮긴다. 알파 값(#RRGGBBAA)은 유지한다.
 */
export function ensureContrast(foreground: string, background: string, minRatio = 4.5) {
  if (contrastRatio(foreground, background) >= minRatio) return foreground;
  const { rgb, alpha } = parseHex(foreground);
  const [L, a, b] = rgbToOklab(rgb);
  const darken = luminance(parseHex(background).rgb) > 0.18;
  for (let step = 1; step <= 100; step++) {
    const nextL = darken ? L - step * 0.01 : L + step * 0.01;
    const candidate = toHex(oklabToRgb([Math.min(1, Math.max(0, nextL)), a, b]), alpha);
    if (contrastRatio(candidate, background) >= minRatio) return candidate;
  }
  return darken ? `#000000${alpha}` : `#ffffff${alpha}`;
}

type ThemeLike = {
  colors?: Record<string, string>;
  tokenColors?: Array<{ settings?: { foreground?: string } }>;
};

/** shiki(TextMate) 테마의 모든 토큰 색과 기본 글자색을 에디터 배경 대비 minRatio 이상으로 맞춘 사본 */
export function withAccessibleTokens<T extends ThemeLike>(theme: T, minRatio = 4.5): T {
  const background = theme.colors?.["editor.background"];
  if (!background) return theme;
  const fix = (color?: string) => (color?.startsWith("#") ? ensureContrast(color, background, minRatio) : color);
  return {
    ...theme,
    colors: { ...theme.colors, "editor.foreground": fix(theme.colors?.["editor.foreground"]) ?? "" },
    tokenColors: theme.tokenColors?.map((rule) =>
      rule.settings?.foreground ? { ...rule, settings: { ...rule.settings, foreground: fix(rule.settings.foreground) } } : rule,
    ),
  };
}
