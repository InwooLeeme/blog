import { circlesPath, starPath } from "./star-atlas-svg.ts";
import { hashUnit } from "./star-atlas.ts";

const WIDTH = 400;
const HEIGHT = 190;
const round = (n: number) => Math.round(n * 10) / 10;

const FOUR = [[42, 44], [4, 106], [32, 107], [64, 105], [43, 80], [45, 142]] as const;

/** 404의 두 4를 별자리로 그리고, 가운데 0은 별이 사라진 점선 궤도로 남긴다. */
export function renderLostSkySvg(): string {
  const fours = [26, 306].map((left) => FOUR.map(([x, y]) => ({ x: left + x, y })));
  const line = fours
    .map(([top, corner, , right, cross, foot]) =>
      `M${top.x} ${top.y}L${corner.x} ${corner.y}L${right.x} ${right.y}M${top.x} ${top.y}L${cross.x} ${cross.y}L${foot.x} ${foot.y}`)
    .join("");
  const stars = fours.flat().map((s, i) => ({ ...s, r: round(2 + hashUnit(`lost:r${i}`) * 1.4) }));
  const dust = Array.from({ length: 60 }, (_, i) => ({
    x: round(hashUnit(`lost:x${i}`) * WIDTH),
    y: round(hashUnit(`lost:y${i}`) * HEIGHT),
    r: round(0.4 + hashUnit(`lost:d${i}`) * 0.8),
  }));
  const lit = [fours[0][0], fours[1][5]];
  return (
    `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true" focusable="false">` +
    `<path class="cover-dust" d="${circlesPath(dust)}"/>` +
    `<path class="cover-line" d="${line}"/>` +
    `<ellipse class="lost-orbit" cx="200" cy="94" rx="72" ry="58"/>` +
    lit.map((s) => `<circle class="cover-glow" cx="${s.x}" cy="${s.y}" r="22"/>`).join("") +
    `<path class="cover-star" d="${circlesPath(stars)}${lit.map((s) => starPath({ ...s, r: 16 })).join("")}"/></svg>`
  );
}
