import type { Colors } from "./stage/protocol";

/** 캔버스가 쓰는 색은 CSS 변수에서 읽는다 */
export function readColors(host: Element): Colors {
  const style = getComputedStyle(host);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return { ink: read("--sky-ink"), paper: read("--sky-bg"), red: read("--sky-red") };
}
