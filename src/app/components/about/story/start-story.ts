import { startBlackHole } from "./black-hole-canvas";
import { startConstellation, type ConstellationElements } from "./constellation-canvas";

/** 소개 상단의 두 캔버스를 켠다. 이 모듈은 마운트한 뒤에 따로 받는다. */
export function startStory(hole: HTMLElement, sky: ConstellationElements) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stopHole = startBlackHole(hole, reducedMotion);
  const constellation = startConstellation(sky, reducedMotion);
  return {
    refresh: constellation.refresh,
    stop: () => {
      stopHole();
      constellation.stop();
    },
  };
}
