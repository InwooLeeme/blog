/**
 * 블랙홀 점묘 계산. 화면의 점마다 빛 한 줄기를 거꾸로 따라가, 휘어진 끝에 원반과 만나는 곳을 구한다.
 * 계산량이 커서 브라우저에서는 Worker에서만 부른다.
 */
import { clamp } from "./easing.ts";
import { createRandom } from "./random.ts";

/** 점 하나의 값 개수: x, y, 원반 반지름(별은 -1), 원반 각도, 밝기, 난수 */
export const POINT_STRIDE = 6;

const INCLINATION = 0.17;
const DISK_INNER = 2.9;
const DISK_OUTER = 10.5;
const MAX_STEPS = 260;

/** step은 광선 격자 간격. 작을수록 점이 많다. 반환하는 y는 위쪽이 +. */
export function traceBlackHole(step: number): Float32Array {
  const random = createRandom(7);
  const cosInc = Math.cos(INCLINATION);
  const sinInc = Math.sin(INCLINATION);
  const points: number[] = [];

  for (let gridY = -5.4; gridY < 6.6; gridY += step) {
    for (let gridX = -11.5; gridX < 11.5; gridX += step) {
      const screenX = gridX + (random() - 0.5) * step * 1.1;
      const screenY = gridY + (random() - 0.5) * step * 1.1;
      let x = screenX;
      let y = screenY * cosInc + 24 * sinInc;
      let z = -24 * cosInc + screenY * sinInc;
      let vx = 0;
      let vy = -sinInc;
      let vz = cosInc;
      let hits = 0;
      // 각운동량의 제곱 — 휘어지는 세기를 정한다
      const lx = y * vz - z * vy;
      const ly = z * vx - x * vz;
      const lz = x * vy - y * vx;
      const momentum2 = lx * lx + ly * ly + lz * lz;

      for (let n = 0; n < MAX_STEPS; n++) {
        const r2 = x * x + y * y + z * z;
        const r = Math.sqrt(r2);
        if (r < 1.02 || (r > 26 && z > 0) || (n > 20 && r > 27)) break;
        const delta = clamp(r * 0.07, 0.03, 0.9);
        const pull = ((-1.5 * momentum2) / (r2 * r2 * r)) * delta;
        const prevX = x;
        const prevY = y;
        const prevZ = z;
        vx += x * pull;
        vy += y * pull;
        vz += z * pull;
        x += vx * delta;
        y += vy * delta;
        z += vz * delta;
        if (prevY * y >= 0) continue;

        // 원반면을 지났다
        const t = prevY / (prevY - y);
        const hitX = prevX + (x - prevX) * t;
        const hitZ = prevZ + (z - prevZ) * t;
        const radius = Math.hypot(hitX, hitZ);
        if (radius <= DISK_INNER || radius >= DISK_OUTER) continue;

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
