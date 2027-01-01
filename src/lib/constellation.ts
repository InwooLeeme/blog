/**
 * 소개 이야기의 별자리: 도형을 별(점)과 선으로 바꾸고, 스크롤 위치에 따라 어느 장면인지 계산한다.
 * 좌표는 중심이 (0, 0)이고 반지름 1 안팎인 단위 좌표다.
 */
import { clamp, ease } from "./easing.ts";
import { createRandom } from "./random.ts";

export type Point = [x: number, y: number];
export type Line = { stars: number[]; red: boolean };
export type Constellation = {
  points: Point[];
  /** 앞에서부터 이 개수만 도형의 별. 나머지는 바깥을 도는 별 */
  shapeStars: number;
  lines: Line[];
};

const TURN = Math.PI * 2;

const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, i): Point => {
    const angle = from + ((to - from) * i) / (count - 1);
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  });

function gearOutline(): Point[] {
  const outline: Point[] = [];
  for (let tooth = 0; tooth < 8; tooth++) {
    for (const [offset, radius] of [[-0.3, 0.62], [-0.19, 0.86], [0.19, 0.86], [0.3, 0.62]]) {
      const angle = ((tooth + offset) / 8) * TURN;
      outline.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
    }
  }
  outline.push(outline[0]);
  return outline;
}

const LEAF_X = [-0.88, -0.6, -0.34, -0.1, 0.1, 0.34, 0.6, 0.88];

/** 장면 순서대로: 탐색 트리, 풍선, 채점지, 마이크, 톱니바퀴. ink는 뼈색 선, red는 붉은 선 */
const SHAPES: { ink: Point[][]; red: Point[][] }[] = [
  {
    ink: [
      [[0, -0.8], [-0.47, -0.33]],
      [[-0.47, -0.33], [-0.74, 0.14]],
      [[-0.47, -0.33], [-0.22, 0.14]],
      [[0.47, -0.33], [0.74, 0.14]],
      ...[0, 1, 2, 3, 4, 6, 7].map((i): Point[] => [[[-0.74, -0.22, 0.22, 0.74][i >> 1], 0.14], [LEAF_X[i], 0.64]]),
      [[0, -0.8], [0.47, -0.33]],
    ],
    red: [[[0, -0.8], [0.47, -0.33], [0.22, 0.14], [0.34, 0.64]]],
  },
  {
    ink: [
      arc(0, -0.34, 0.5, 0.56, TURN / 4, TURN * 1.25, 13),
      [[0, 0.22], [-0.08, 0.33], [0.08, 0.33], [0, 0.22]],
      [[0, 0.33], [0.09, 0.5], [-0.07, 0.68], [0.05, 0.92]],
    ],
    red: [[[-0.3, -0.36], [-0.25, -0.56], [-0.1, -0.7]]],
  },
  {
    ink: [
      [[-0.55, -0.85], [0.3, -0.85], [0.55, -0.58], [0.55, 0.85], [-0.55, 0.85], [-0.55, -0.85]],
      [[0.3, -0.85], [0.3, -0.58], [0.55, -0.58]],
      [[-0.32, -0.4], [0.12, -0.4]],
      [[-0.32, -0.15], [0.32, -0.15]],
    ],
    red: [[[-0.28, 0.36], [-0.07, 0.6], [0.34, 0.12]]],
  },
  {
    ink: [
      [[-0.24, -0.55], [-0.17, -0.78], [0, -0.87], [0.17, -0.78], [0.24, -0.55], [0.24, -0.05], [0.17, 0.16], [0, 0.24], [-0.17, 0.16], [-0.24, -0.05], [-0.24, -0.55]],
      [[-0.45, -0.1], [-0.38, 0.24], [-0.2, 0.44], [0, 0.5], [0.2, 0.44], [0.38, 0.24], [0.45, -0.1]],
      [[0, 0.5], [0, 0.84]],
      [[-0.26, 0.84], [0, 0.84], [0.26, 0.84]],
    ],
    red: [arc(0.3, -0.34, 0.36, 0.36, -0.7, 0.7, 5), arc(0.3, -0.34, 0.62, 0.62, -0.7, 0.7, 6)],
  },
  {
    ink: [gearOutline()],
    red: [[[-0.44, 0.02], [-0.2, 0.02], [-0.1, -0.28], [0.06, 0.3], [0.17, 0.02], [0.44, 0.02]]],
  },
];

/** 같은 자리의 점은 별 하나로 합치고, 선은 별 번호의 나열로 바꾼다. */
function toStarsAndLines(shape: { ink: Point[][]; red: Point[][] }): Constellation {
  const points: Point[] = [];
  const indexByPosition = new Map<string, number>();
  const indexOf = (point: Point) => {
    const key = point.map((v) => v.toFixed(3)).join();
    let index = indexByPosition.get(key);
    if (index === undefined) {
      index = points.length;
      points.push(point);
      indexByPosition.set(key, index);
    }
    return index;
  };
  const toLine = (red: boolean) => (line: Point[]): Line => ({ stars: line.map(indexOf), red });
  const lines = [...shape.ink.map(toLine(false)), ...shape.red.map(toLine(true))];
  return { points, shapeStars: points.length, lines };
}

/** 모든 장면이 같은 수의 별을 쓰도록 모자란 만큼 바깥 둘레에 채운다. */
export function buildSky() {
  const random = createRandom(7);
  const constellations = SHAPES.map(toStarsAndLines);
  const starTotal = Math.max(...constellations.map((c) => c.points.length));
  const stars = Array.from({ length: starTotal }, () => ({ size: 0.7 + random() * 0.9, phase: random() * 9 }));
  for (const { points } of constellations) {
    while (points.length < starTotal) {
      const angle = random() * TURN;
      const radius = 1.02 + random() * 0.3;
      points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
    }
  }
  const dust = Array.from({ length: 150 }, () => [random(), random(), random()] as const);
  return { constellations, stars, dust };
}

/** 두 별자리 사이를 옮겨 가는 별의 위치. 별마다 조금씩 늦게 출발하고 살짝 휘어 간다. */
export function morphStar(from: Point, to: Point, progress: number, index: number): Point {
  const e = ease(clamp(progress * 1.35 - ((index % 9) / 9) * 0.35));
  const swirl = Math.sin(e * Math.PI) * 0.22;
  const x = from[0] + (to[0] - from[0]) * e;
  const y = from[1] + (to[1] - from[1]) * e;
  return [x - y * swirl, y + x * swirl];
}

/** 화면 위에서 읽는 줄의 높이. offset은 헤더 높이. 좁은 화면은 위 절반을 별자리가 차지한다. */
export function readingLine(viewportHeight: number, offset: number, narrow: boolean) {
  return offset + (viewportHeight - offset) * (narrow ? 0.69 : 0.5);
}

/** 읽는 줄이 지난 곳을 장면 번호로. 두 장면 사이는 소수가 된다. */
export function storyPosition(line: number, sceneMiddles: number[]) {
  if (sceneMiddles.length === 0 || line <= sceneMiddles[0]) return 0;
  for (let i = 0; i < sceneMiddles.length - 1; i++) {
    if (line < sceneMiddles[i + 1]) {
      return i + (line - sceneMiddles[i]) / (sceneMiddles[i + 1] - sceneMiddles[i]);
    }
  }
  return sceneMiddles.length - 1;
}

/** 장면 번호(소수)를 옮겨 가기 전후의 장면과 진행도로. 장면 근처에서는 도형이 머문다. */
export function sceneTransition(position: number, sceneCount: number) {
  const from = Math.min(sceneCount - 2, Math.floor(position));
  return { from, progress: ease(clamp((position - from - 0.26) / 0.48)) };
}
