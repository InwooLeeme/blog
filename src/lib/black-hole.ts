/**
 * 블랙홀 점묘 계산. 화면의 점마다 빛 한 줄기를 거꾸로 따라가, 휘어진 끝에 원반과 만나는 곳을 구한다.
 * 브라우저에서는 그리기 Worker에서 부르고, Worker를 못 쓸 때만 메인 스레드에서 부른다.
 */
import { clamp } from "./easing.ts";
import { createRandom } from "./random.ts";

/** 점 하나의 값 개수: x, y, 원반 반지름(별은 -1), 원반 각도, 밝기, 난수 */
export const POINT_STRIDE = 6;

const INCLINATION = 0.17;
const DISK_INNER = 2.9;
const DISK_OUTER = 10.5;
/** 카메라에서 블랙홀까지의 거리 */
const DISTANCE = 24;
/** 광선이 이보다 블랙홀에서 멀리 지나가면 원반에 닿지 않는다 */
const MAX_IMPACT = 13.4;
const ANGLE_STEP = 0.02;
const MAX_ANGLE = 3 * Math.PI;
const ANGLE_COUNT = Math.ceil(MAX_ANGLE / ANGLE_STEP) + 2;
/** 궤도 표의 줄 수(충돌 계수를 나눈 수) */
const ORBIT_ROWS = 600;

/**
 * 충돌 계수가 impact인 광선의 u = 1/r 를 궤도각을 따라 적분한다: u'' = -u + 1.5u².
 * 사건의 지평선 안으로 들어가거나(u > 1) 멀리 빠져나가면(u <= 0) 멈추고, 그 뒤는 0으로 남는다.
 */
function traceOrbit(impact: number, table: Float32Array, offset: number) {
  const angle = Math.atan2(impact, DISTANCE);
  let u = 1 / Math.hypot(DISTANCE, impact);
  let slope = Math.cos(angle) * u / Math.sin(angle);
  const advance = (delta: number) => {
    slope += ((-u + 1.5 * u * u) * delta) / 2;
    u += slope * delta;
    slope += ((-u + 1.5 * u * u) * delta) / 2;
  };
  const first = Math.ceil(angle / ANGLE_STEP);
  advance(first * ANGLE_STEP - angle);
  for (let i = first; i < ANGLE_COUNT; i++) {
    table[offset + i] = u;
    if (u <= 0 || u > 1) return;
    advance(ANGLE_STEP);
  }
}

/**
 * step은 광선 격자 간격. 작을수록 점이 많다. 반환하는 y는 위쪽이 +.
 * 광선의 휘어진 모양은 충돌 계수만으로 정해지므로, 궤도를 표로 한 번 만들고 점마다 원반면을 만나는 각도만 찾아본다.
 */
export function traceBlackHole(step: number): Float32Array {
  const random = createRandom(7);
  const cosInc = Math.cos(INCLINATION);
  const sinInc = Math.sin(INCLINATION);
  const orbits = new Float32Array(ORBIT_ROWS * ANGLE_COUNT);
  for (let row = 0; row < ORBIT_ROWS; row++) {
    traceOrbit(((row + 0.5) / ORBIT_ROWS) * MAX_IMPACT, orbits, row * ANGLE_COUNT);
  }

  const points: number[] = [];
  for (let gridY = -5.4; gridY < 6.6; gridY += step) {
    for (let gridX = -11.5; gridX < 11.5; gridX += step) {
      const screenX = gridX + (random() - 0.5) * step * 1.1;
      const screenY = gridY + (random() - 0.5) * step * 1.1;
      const impact = Math.hypot(screenX, screenY);
      const row = Math.min(ORBIT_ROWS - 1, Math.floor((impact / MAX_IMPACT) * ORBIT_ROWS));

      // 이 광선의 궤도면이 원반면과 만나는 첫 궤도각. 그다음 교차는 반 바퀴마다 온다.
      let angle = Math.atan2(-sinInc * impact, screenY * cosInc);
      if (angle < 0) angle += Math.PI;
      // 출발점(카메라)보다 뒤에서 만나는 것은 세지 않는다
      if (angle < Math.atan2(impact, DISTANCE) + ANGLE_STEP) angle += Math.PI;

      let hits = 0;
      for (; angle < MAX_ANGLE; angle += Math.PI) {
        const position = angle / ANGLE_STEP;
        const index = Math.floor(position);
        const before = orbits[row * ANGLE_COUNT + index];
        const after = orbits[row * ANGLE_COUNT + index + 1];
        if (before <= 0 || after <= 0 || before > 1 || after > 1) break;
        const radius = 1 / (before + (after - before) * (position - index));
        if (radius <= DISK_INNER || radius >= DISK_OUTER) continue;

        const hitX = (radius * Math.sin(angle) * screenX) / impact;
        const hitZ = radius * (-Math.cos(angle) * cosInc + ((Math.sin(angle) * screenY) / impact) * sinInc);
        const speed = Math.sqrt(0.5 / radius) * 1.05;
        const doppler = 1 / (1 + ((speed * hitX) / radius) * cosInc);
        const edge = clamp((radius - DISK_INNER) * 2.5) * clamp((DISK_OUTER - radius) / 5);
        points.push(
          screenX,
          screenY,
          radius,
          Math.atan2(hitZ, hitX),
          Math.min(1.5, 1.9 * (3 / radius) ** 1.25 * doppler ** 3.2 * edge * (hits ? 0.75 : 1)),
          random(),
        );
        if (++hits > 2) break;
      }
    }
  }
  return new Float32Array(points);
}

/** 캔버스 안에서 블랙홀의 중심과 배율 */
export type HoleView = [centerX: number, centerY: number, scale: number];

export function placeBlackHole(width: number, height: number): HoleView {
  return width < 620
    ? [width * 0.5, height * 0.4, width / 17]
    : [width * 0.55, height * 0.42, Math.min(width / 22, height / 11.5)];
}

/** 광선 점(y를 화면 방향으로 뒤집은 것) 뒤에, 블랙홀을 비켜 뿌린 배경 별을 붙인다. */
export function composeHolePoints(
  rays: Float32Array,
  width: number,
  height: number,
  [centerX, centerY, scale]: HoleView,
  starCount: number,
  random: () => number,
): Float32Array {
  const stars: number[] = [];
  for (let i = 0; i < starCount; i++) {
    const x = random() * width;
    const y = random() * height;
    if (Math.hypot((x - centerX) / scale / 9, (y - centerY) / scale / 4) < 1) continue;
    stars.push(x, y, -1, 0, random() ** 2 * 0.6 + 0.12, random());
  }
  const points = new Float32Array(rays.length + stars.length);
  points.set(rays);
  for (let i = 1; i < rays.length; i += POINT_STRIDE) points[i] *= -1;
  points.set(stars, rays.length);
  return points;
}

/** 계산된 색 "rgb(r, g, b)"를 셰이더가 쓰는 0~1 값으로 */
export function cssRgbToUnit(color: string): [number, number, number] {
  const [r = 0, g = 0, b = 0] = (color.match(/[\d.]+/g) ?? []).map(Number);
  return [r / 255, g / 255, b / 255];
}

/** 광선 점 중 ratio만큼만 고른다. 같은 점 번호는 늘 같은 결과라 다시 그려도 모양이 유지된다. */
export function thinRays(rays: Float32Array, ratio: number): Float32Array {
  return rays.filter((_, i) => {
    const value = Math.sin(Math.floor(i / POINT_STRIDE) * 12.9898) * 43758.5;
    return value - Math.floor(value) < ratio;
  });
}
