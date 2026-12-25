import type { PostMeta } from "./posts";
import { starPath, circlesPath } from "./star-atlas-svg.ts";
import { hashUnit } from "./star-atlas.ts";

const WIDTH = 400;
const HEIGHT = 210;

const SERIES_HUES = new Map([
  ["AtCoder Weekday Contest", 200],
  ["BOJ 풀이 로그", 165],
  ["LeetCode Day", 75],
  ["AWS SAA", 285],
  ["JUNGOL 풀이 로그", 350],
]);

export function getCoverHue(meta: Pick<PostMeta, "series">): number {
  return SERIES_HUES.get(meta.series ?? "") ?? 225;
}

const round = (n: number) => Math.round(n * 10) / 10;

/** 시리즈의 별자리. 별 하나가 글 하나이고, 마지막 회차가 가장 밝다. */
export function renderSeriesSvg(name: string, episodes: number, height = HEIGHT): string {
  const at = (key: string) => hashUnit(`${name}:${key}`);
  const step = (WIDTH - 72) / Math.max(episodes - 1, 1);
  const jitter = Math.min(step * 0.4, 24);
  const top = 24;
  const span = height - top * 2;
  let level = 0.35 + at("start") * 0.3;
  const stars = Array.from({ length: episodes }, (_, i) => {
    if (i) level += (level > 0.5 ? -1 : 1) * (0.15 + at(`y${i}`) * 0.4);
    return {
      x: round(episodes === 1 ? WIDTH / 2 : 36 + step * i + (at(`x${i}`) - 0.5) * jitter),
      y: round(top + level * span),
      r: round(1.9 + at(`r${i}`) * 1.2),
    };
  });
  return drawSky(at, stars, episodes - 1, height);
}

/** 표지 그림이 없는 글에 slug마다 다른 별자리를 그린다. 같은 글은 항상 같은 그림이 나온다. */
export function renderCoverSvg(slug: string, height = HEIGHT): string {
  const at = (key: string) => hashUnit(`${slug}:${key}`);
  const count = 5 + Math.floor(at("count") * 3);
  const stars = Array.from({ length: count }, (_, i) => ({
    x: round(48 + ((WIDTH - 96) * (i + 0.15 + at(`x${i}`) * 0.7)) / count),
    // 높이가 달라도 별의 상대 위치는 같아서, 목록의 표지가 글 상단으로 늘어날 때 별이 어긋나지 않는다
    y: round(((38 + at(`y${i}`) * (HEIGHT - 92)) * height) / HEIGHT),
    r: 2.2 + at(`r${i}`) * 1.6,
  }));
  return drawSky(at, stars, Math.floor(at("main") * count), height);
}

type Star = { x: number; y: number; r: number };

function drawSky(at: (key: string) => number, stars: Star[], main: number, height: number): string {
  const dust = Array.from({ length: 46 }, (_, i) => ({
    x: round(at(`dx${i}`) * WIDTH),
    y: round(at(`dy${i}`) * height),
    r: round(0.4 + at(`dr${i}`) * 0.8),
  }));
  const lit = stars[main];
  return (
    `<svg viewBox="0 0 ${WIDTH} ${height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">` +
    `<path class="cover-dust" d="${circlesPath(dust)}"/>` +
    `<path class="cover-line" d="M${stars.map((s) => `${s.x} ${s.y}`).join("L")}"/>` +
    `<circle class="cover-glow" cx="${lit.x}" cy="${lit.y}" r="26"/>` +
    `<path class="cover-star" d="${circlesPath(stars.map((s) => ({ ...s, r: round(s.r) })))}${starPath({ ...lit, r: 20 })}"/></svg>`
  );
}
