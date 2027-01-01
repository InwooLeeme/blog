import { layoutEndScene } from "@/lib/watcher";
import { startBlackHole } from "./black-hole-canvas";
import { watchTheme } from "./watch-theme";
import { startWatcher } from "./watcher-canvas";

/** 마지막 장면: 멀리 있는 블랙홀과 바라보는 사람. 화면에 가까워지면 따로 받는다. */
export function startEnd(far: HTMLElement, watcher: HTMLElement, text: HTMLElement) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layout = () => layoutEndScene(watcher.clientWidth, watcher.clientHeight, text.offsetTop);
  const blackHole = startBlackHole(far, reducedMotion, {
    place: () => {
      const { x, holeY, holeScale } = layout();
      return [x, holeY, holeScale];
    },
    stars: 420,
    rayRatio: 0.42,
    smoothPointer: false,
  });
  const person = startWatcher(watcher, layout, reducedMotion);

  // 글의 줄 수가 바뀌면(언어, 글꼴) 언덕과 블랙홀의 자리도 옮긴다
  let textTop = text.offsetTop;
  const resize = new ResizeObserver(() => {
    person.relayout();
    if (text.offsetTop !== textTop) {
      textTop = text.offsetTop;
      blackHole.relayout();
    }
  });
  resize.observe(watcher);
  resize.observe(text);
  const unwatch = watchTheme(() => {
    blackHole.recolor();
    person.recolor();
  });

  return () => {
    resize.disconnect();
    unwatch();
    blackHole.stop();
    person.stop();
  };
}
