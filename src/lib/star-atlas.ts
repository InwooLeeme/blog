import type { PostItem } from "./posts";
import { getPostKind } from "./post-display.ts";

/**
 * 홈 성도(星圖) 히어로의 좌표 계산.
 * 글 하나가 별 하나다. 가로는 발행 순서(오른쪽이 최신), 세로는 시리즈별 띠,
 * 같은 시리즈의 별은 발행 순서대로 선으로 이어 별자리가 된다.
 * 같은 글 목록이면 항상 같은 하늘이 나오도록 난수 대신 slug 해시만 쓴다.
 */

export const ATLAS_WIDTH = 1200;
export const ATLAS_HEIGHT = 320;

const PAD_X = 48;
const PAD_TOP = 40;
const PAD_BOTTOM = 44;
const TICK_MIN_GAP = 96;
const BACKGROUND_STAR_COUNT = 90;

export type AtlasStar = {
  slug: string;
  title: string;
  date: string;
  series: string | null;
  bright: boolean;
  x: number;
  y: number;
};

export type AtlasConstellation = {
  name: string;
  /** 별자리가 시작되는 첫 글 */
  firstSlug: string;
  /** 첫 별 위에 붙는 이름표 위치 */
  labelX: number;
  labelY: number;
  points: Array<[number, number]>;
};

export type AtlasTick = { x: number; label: string };

export type AtlasBackgroundStar = { x: number; y: number; r: number; twinkle: number | null };

export type StarAtlas = {
  stars: AtlasStar[];
  constellations: AtlasConstellation[];
  ticks: AtlasTick[];
  background: AtlasBackgroundStar[];
  latest: AtlasStar | null;
  /** 첫 글과 마지막 글의 달 — 예: "2025.12 — 2026.12" */
  epoch: string | null;
};

/** FNV-1a 32비트 해시에 murmur3 마무리 섞기를 더해 [0, 1)로. 끝 글자만 다른 키끼리도 값이 고르게 흩어진다. */
export function hashUnit(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}

/** "2026-12-19" → "2026.12" */
export function formatAtlasMonth(date: string) {
  return date.slice(0, 7).replace("-", ".");
}

function dayNumber(date: string) {
  return Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / 86_400_000;
}

export function buildStarAtlas(posts: PostItem[]): StarAtlas {
  const ordered = posts
    .slice()
    .sort((a, b) => a.meta.date.localeCompare(b.meta.date) || a.slug.localeCompare(b.slug));

  const background = buildBackground();
  if (ordered.length === 0) {
    return { stars: [], constellations: [], ticks: [], background, latest: null, epoch: null };
  }

  // 시리즈 띠는 처음 시작된 순서대로 위에서 아래로 쌓는다. 시리즈가 없는 글은 띠 없이 하늘 전체에 흩어진다.
  const lanes: string[] = [];
  for (const post of ordered) {
    const series = post.meta.series;
    if (series && !lanes.includes(series)) lanes.push(series);
  }

  const plotWidth = ATLAS_WIDTH - PAD_X * 2;
  const plotHeight = ATLAS_HEIGHT - PAD_TOP - PAD_BOTTOM;
  const laneHeight = plotHeight / Math.max(1, lanes.length);

  const firstDay = dayNumber(ordered[0].meta.date);
  const span = Math.max(1, dayNumber(ordered[ordered.length - 1].meta.date) - firstDay);
  const n = ordered.length;

  const stars: AtlasStar[] = ordered.map((post, index) => {
    // 발행 순서(고른 간격)와 실제 날짜(몰린 시기는 빽빽하게)를 섞어 자연스러운 하늘을 만든다.
    const rankFrac = n === 1 ? 0.5 : index / (n - 1);
    const timeFrac = (dayNumber(post.meta.date) - firstDay) / span;
    const jitterX = (hashUnit(`${post.slug}:x`) - 0.5) * 14;
    const x = PAD_X + plotWidth * (0.6 * rankFrac + 0.4 * timeFrac) + jitterX;

    const series = post.meta.series ?? null;
    const lane = series ? lanes.indexOf(series) : -1;
    const y =
      lane >= 0
        ? PAD_TOP + laneHeight * (lane + 0.5) + (hashUnit(`${post.slug}:y`) - 0.5) * laneHeight * 0.7
        : PAD_TOP + 12 + hashUnit(`${post.slug}:y`) * (plotHeight - 24);

    return {
      slug: post.slug,
      title: post.meta.title,
      date: post.meta.date,
      series,
      bright: getPostKind(post.meta) === "article",
      x: round(Math.min(ATLAS_WIDTH - PAD_X / 2, Math.max(PAD_X / 2, x))),
      y: round(y),
    };
  });

  const constellations: AtlasConstellation[] = lanes.map((name) => {
    const members = stars.filter((star) => star.series === name);
    const first = members[0];
    // 이름표가 별이나 선을 가리지 않도록, 이름표 폭 안에 드는 별들 중 가장 높은 별보다 위에 둔다.
    const labelWidth = name.length * 9 + 16;
    const covered = members.filter((star) => star.x <= first.x + labelWidth);
    const top = Math.min(...covered.map((star) => star.y));
    return {
      name,
      firstSlug: first.slug,
      labelX: first.x,
      labelY: round(Math.max(16, top - 14)),
      points: members.map((star) => [star.x, star.y]),
    };
  });

  // 별은 날짜순이라 같은 달은 이어서 나온다. 달이 바뀐 첫 별마다 눈금을 두되, 앞 눈금과 너무 가까우면 건너뛴다.
  const ticks: AtlasTick[] = [];
  let month = "";
  for (const star of stars) {
    const label = formatAtlasMonth(star.date);
    if (label === month) continue;
    month = label;
    const prev = ticks[ticks.length - 1];
    if (prev && star.x - prev.x < TICK_MIN_GAP) continue;
    ticks.push({ x: star.x, label });
  }

  return {
    stars,
    constellations,
    ticks,
    background,
    latest: stars[stars.length - 1],
    epoch: `${formatAtlasMonth(ordered[0].meta.date)} — ${formatAtlasMonth(ordered[ordered.length - 1].meta.date)}`,
  };
}

function buildBackground(): AtlasBackgroundStar[] {
  const stars: AtlasBackgroundStar[] = [];
  for (let i = 0; i < BACKGROUND_STAR_COUNT; i++) {
    const size = hashUnit(`bg:${i}:r`);
    const twinkle = hashUnit(`bg:${i}:t`);
    stars.push({
      x: round(hashUnit(`bg:${i}:x`) * ATLAS_WIDTH),
      y: round(hashUnit(`bg:${i}:y`) * ATLAS_HEIGHT),
      r: round(0.4 + size * size * 1.1),
      // 다섯 개 중 하나만 반짝이고, 반짝임 시작 시점(0~5초)을 흩어 둔다.
      twinkle: twinkle < 0.2 ? round(twinkle * 25) : null,
    });
  }
  return stars;
}
