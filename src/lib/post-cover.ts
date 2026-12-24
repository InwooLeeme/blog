import type { PostMeta } from "./posts";
import { starPath, circlesPath } from "./star-atlas-svg.ts";
import { hashUnit } from "./star-atlas.ts";

const WIDTH = 400;
const HEIGHT = 210;

const SERIES_HUES: Record<string, number> = {
  "AtCoder Weekday Contest": 200,
  "BOJ 풀이 로그": 165,
  "LeetCode Day": 75,
  "AWS SAA": 285,
  "JUNGOL 풀이 로그": 350,
};

export function getCoverHue(meta: Pick<PostMeta, "series">): number {
  return (meta.series && SERIES_HUES[meta.series]) || 225;
}

/** 엇갈린 배치에서 쓰는 표지 높이. 같은 글은 항상 같은 높이다. */
export function getCoverHeight(slug: string): number {
  return [180, 225, 275][Math.floor(hashUnit(`${slug}:height`) * 3)];
}

const round = (n: number) => Math.round(n * 10) / 10;

/** 표지 그림이 없는 글에 slug마다 다른 별자리를 그린다. 같은 글은 항상 같은 그림이 나온다. */
export function renderCoverSvg(slug: string): string {
  const at = (key: string) => hashUnit(`${slug}:${key}`);
  const count = 5 + Math.floor(at("count") * 3);
  const stars = Array.from({ length: count }, (_, i) => ({
    x: round(48 + ((WIDTH - 96) * (i + 0.15 + at(`x${i}`) * 0.7)) / count),
    y: round(38 + at(`y${i}`) * (HEIGHT - 92)),
    r: 2.2 + at(`r${i}`) * 1.6,
  }));
  const main = Math.floor(at("main") * count);
  const dust = Array.from({ length: 46 }, (_, i) => ({
    x: round(at(`dx${i}`) * WIDTH),
    y: round(at(`dy${i}`) * HEIGHT),
    r: round(0.4 + at(`dr${i}`) * 0.8),
  }));
  const lit = stars[main];
  return (
    `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">` +
    `<path class="cover-dust" d="${circlesPath(dust)}"/>` +
    `<path class="cover-line" d="M${stars.map((s) => `${s.x} ${s.y}`).join("L")}"/>` +
    `<circle class="cover-glow" cx="${lit.x}" cy="${lit.y}" r="26"/>` +
    `<path class="cover-star" d="${circlesPath(stars.map((s) => ({ ...s, r: round(s.r) })))}${starPath({ ...lit, r: 20 })}"/></svg>`
  );
}
