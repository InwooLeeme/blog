import { startBlackHole } from "./black-hole-canvas";
import { startConstellation, type ConstellationElements } from "./constellation-canvas";

/** 소개 상단의 두 캔버스를 켠다. 이 모듈은 마운트한 뒤에 따로 받는다. */
export function startStory(hole: HTMLElement, sky: ConstellationElements) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const blackHole = startBlackHole(hole, reducedMotion);
  let constellation: ReturnType<typeof startConstellation> | null = null;

  // 별자리는 화면에 들어올 무렵에 따로 켜서, 블랙홀과 같은 작업에서 초기화하지 않는다
  const approach = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      approach.disconnect();
      constellation = startConstellation(sky, reducedMotion);
    },
    { rootMargin: "0px 0px -10% 0px" },
  );
  approach.observe(sky.host);

  // 테마는 <html>의 class로 바뀐다
  const theme = new MutationObserver(() => {
    blackHole.recolor();
    constellation?.recolor();
  });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  return {
    refresh: () => constellation?.refresh(),
    stop: () => {
      approach.disconnect();
      theme.disconnect();
      blackHole.stop();
      constellation?.stop();
    },
  };
}
