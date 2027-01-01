/**
 * 마지막 장면 "바라보는 사람"의 모양과 계산. 단위는 앉은키 1, 바닥이 y=0이다.
 */
import { clamp } from "./easing.ts";

export type Point = [x: number, y: number];

/** 점 배열을 지나는 닫힌 곡선(Catmull-Rom) */
export const smoothClosed = (points: Point[], segments = 7): Point[] =>
  points.flatMap((current, i) => {
    const count = points.length;
    const previous = points[(i + count - 1) % count];
    const next = points[(i + 1) % count];
    const after = points[(i + 2) % count];
    return Array.from({ length: segments }, (_, j): Point => {
      const t = j / segments;
      const at = (k: 0 | 1) =>
        0.5 *
        (2 * current[k] +
          (next[k] - previous[k]) * t +
          (2 * previous[k] - 5 * current[k] + 4 * next[k] - after[k]) * t * t +
          (3 * current[k] - previous[k] - 3 * next[k] + after[k]) * t ** 3);
      return [at(0), at(1)];
    });
  });

/** 왼쪽 절반을 오른쪽으로 접어 좌우 대칭인 외곽선을 만든다. x=0인 점은 한 번만 쓴다. */
const mirrored = (half: Point[]): Point[] => [
  ...half,
  ...half.slice().reverse().filter((p) => p[0]).map(([x, y]): Point => [-x, y]),
];

export function insidePolygon(polygon: Point[], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** 가장 가까운 가장자리까지의 거리와, 그쪽을 향한 방향 */
export function nearestEdge(polygon: Point[], x: number, y: number): [distance: number, dx: number, dy: number] {
  let best = 9;
  let dx = 0;
  let dy = -1;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[j];
    const [bx, by] = polygon[i];
    const ux = bx - ax;
    const uy = by - ay;
    const length2 = ux * ux + uy * uy || 1e-9;
    const t = clamp(((x - ax) * ux + (y - ay) * uy) / length2);
    const px = ax + ux * t;
    const py = ay + uy * t;
    const distance = Math.hypot(x - px, y - py);
    if (distance < best) {
      best = distance;
      dx = (px - x) / (distance || 1);
      dy = (py - y) / (distance || 1);
    }
  }
  return [best, dx, dy];
}

export function distanceToPolyline(line: Point[], x: number, y: number) {
  let best = 9;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    const ux = bx - ax;
    const uy = by - ay;
    const t = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy));
    best = Math.min(best, Math.hypot(x - ax - ux * t, y - ay - uy * t));
  }
  return best;
}

export type Part = {
  polygon: Point[];
  /** 회전과 크기 변화의 중심 */
  joint: Point;
  /** 옷이 아니라 단단한 물건. 테두리를 더 또렷하게 찍는다 */
  hard?: boolean;
  /** 안쪽 주름과 머릿결 */
  lines?: Point[][];
};

const HAIR = smoothClosed(
  [[-0.02, -1.035], [-0.085, -1.02], [-0.135, -0.965], [-0.158, -0.9], [-0.15, -0.84], [-0.162, -0.79], [-0.128, -0.79], [-0.13, -0.74], [-0.095, -0.755], [-0.08, -0.712], [-0.045, -0.738], [-0.015, -0.7], [0.02, -0.736], [0.055, -0.706], [0.078, -0.748], [0.118, -0.728], [0.122, -0.785], [0.157, -0.79], [0.146, -0.85], [0.153, -0.91], [0.126, -0.975], [0.075, -1.02], [0.045, -1.03], [0.0, -1.062], [0.005, -1.036]],
  4,
);

export const PARTS = {
  tripod: {
    polygon: [[-0.012, -0.52], [0.012, -0.52], [0.02, -0.4], [0.17, 0.02], [0.145, 0.02], [0.008, -0.37], [0.008, 0.03], [-0.012, 0.03], [-0.01, -0.37], [-0.15, 0.02], [-0.172, 0.02], [-0.02, -0.4]],
    joint: [-0.86, 0],
    hard: true,
  },
  tube: {
    polygon: [[-0.24, -0.04], [-0.2, -0.05], [-0.2, -0.062], [0.08, -0.062], [0.08, -0.078], [0.3, -0.078], [0.3, 0.078], [0.08, 0.078], [0.08, 0.062], [-0.2, 0.062], [-0.2, 0.05], [-0.24, 0.04]],
    joint: [-0.86, -0.55],
    hard: true,
  },
  legLeft: {
    polygon: smoothClosed([[-0.1, -0.13], [-0.3, -0.185], [-0.47, -0.14], [-0.56, -0.05], [-0.5, 0.03], [-0.1, 0.04]]),
    joint: [0, 0],
  },
  legRight: {
    polygon: smoothClosed([[0.1, 0.04], [0.5, 0.03], [0.57, -0.05], [0.48, -0.15], [0.31, -0.18], [0.1, -0.13]]),
    joint: [0, 0],
  },
  torso: {
    polygon: smoothClosed(mirrored([[0, -0.73], [-0.12, -0.71], [-0.222, -0.645], [-0.28, -0.5], [-0.312, -0.33], [-0.302, -0.2], [-0.268, -0.1], [-0.262, 0], [-0.15, 0.045], [0, 0.05]])),
    joint: [0, 0],
    lines: [
      [[-0.205, -0.5], [-0.232, -0.36], [-0.222, -0.2], [-0.19, -0.1]],
      [[0.205, -0.5], [0.232, -0.36], [0.222, -0.2], [0.19, -0.1]],
      [[-0.15, -0.07], [-0.05, -0.045], [0.06, -0.05], [0.15, -0.075]],
      [[-0.17, -0.16], [-0.09, -0.125], [-0.03, -0.12]],
    ],
  },
  hood: {
    polygon: smoothClosed(mirrored([[0, -0.785], [-0.12, -0.765], [-0.188, -0.69], [-0.165, -0.595], [-0.09, -0.525], [0, -0.5]])),
    joint: [0, 0],
    lines: [[[-0.13, -0.675], [-0.075, -0.61], [0, -0.59], [0.075, -0.61], [0.13, -0.675]]],
  },
  head: {
    polygon: HAIR.map(([x, y]): Point => [x, y + 0.72]),
    joint: [0, -0.72],
    lines: [
      [[0.035, -0.25], [-0.03, -0.262], [-0.09, -0.215], [-0.118, -0.14]],
      [[0.035, -0.25], [-0.02, -0.19], [-0.05, -0.1], [-0.045, -0.05]],
      [[0.035, -0.25], [0.045, -0.16], [0.022, -0.06]],
      [[0.035, -0.25], [0.095, -0.2], [0.112, -0.11]],
    ],
  },
} satisfies Record<string, Part>;

export type PartName = keyof typeof PARTS;

/** 점을 뿌릴 상자 [x, y, 너비, 높이] */
export function partBox({ polygon }: Part): [number, number, number, number] {
  const xs = polygon.map((p) => p[0]);
  const ys = polygon.map((p) => p[1]);
  const pad = 0.03;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return [x, y, Math.max(...xs) - x + pad, Math.max(...ys) - y + pad];
}

/** 빛은 위의 블랙홀에서 온다. 위를 향한 가장자리일수록 점이 촘촘하다. */
export function dotLight(part: Part, x: number, y: number) {
  const [distance, dx, dy] = nearestEdge(part.polygon, x, y);
  const up = clamp(-dy * 0.85 + Math.abs(dx) * 0.35);
  let light =
    Math.exp(-distance / (part.hard ? 0.011 : 0.0125)) * (0.5 + 1.1 * up) + Math.exp(-distance / 0.07) * 0.16 * up + 0.004;
  for (const line of part.lines ?? []) light += 0.55 * Math.exp(-distanceToPolyline(line, x, y) / 0.006);
  return light;
}

/** 왼쪽에서 오른쪽으로 지나가는 바람. 세졌다 약해졌다 한다. */
export function windStrength(x: number, time: number) {
  const gust = 0.5 + 0.5 * Math.sin(time * 0.43 - x * 0.0021) * Math.sin(time * 0.19 + 1.3 - x * 0.0009);
  return 0.18 + 0.95 * gust * gust + 0.2 * gust * Math.sin(time * 2.3 - x * 0.017);
}

export type EndLayout = {
  width: number;
  height: number;
  /** 언덕 꼭대기의 높이. 아래 글자 위에 둔다 */
  ground: number;
  /** 사람과 블랙홀의 가로 중심 */
  x: number;
  holeY: number;
  holeScale: number;
  /** 앉은키 1의 픽셀 길이 */
  unit: number;
};

export function layoutEndScene(width: number, height: number, textTop: number): EndLayout {
  const narrow = width < 620;
  const ground = textTop - (narrow ? 34 : 44);
  return {
    width,
    height,
    ground,
    x: width * 0.5,
    holeY: ground * 0.34,
    holeScale: Math.min(width / (narrow ? 22 : 30), ground / 17),
    unit: Math.min(narrow ? 150 : 215, ground * 0.4),
  };
}

/** 언덕 능선의 y */
export function ridgeHeight(x: number, { width, height, ground, x: center }: EndLayout) {
  const u = (x - center) / width;
  return (
    ground + height * 0.11 * u * u + Math.sin(x * 0.021) * 2.2 + Math.sin(x * 0.0067 + 1) * 4 - 4 * Math.exp(-u * u * 40)
  );
}

/** 2차 곡선 위를 약 spacing 간격으로 지나며 점의 자리를 알려 준다. 길이는 어림값이다. */
export function forEachDot(
  [ax, ay]: Point,
  [bx, by]: Point,
  [ex, ey]: Point,
  spacing: number,
  visit: (x: number, y: number) => void,
) {
  const length = (Math.hypot(ex - ax, ey - ay) + Math.hypot(bx - ax, by - ay) + Math.hypot(ex - bx, ey - by)) / 2;
  const step = spacing / Math.max(length, spacing);
  for (let t = 0; t <= 1; t += step) {
    const u = 1 - t;
    visit(u * u * ax + 2 * u * t * bx + t * t * ex, u * u * ay + 2 * u * t * by + t * t * ey);
  }
}
