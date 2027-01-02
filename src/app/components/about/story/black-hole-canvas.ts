/**
 * 블랙홀 캔버스의 화면 쪽. 크기, 색, 포인터, 보임 여부만 재서 보내고 그리기는 stage가 한다.
 */
import { cssRgbToUnit, placeBlackHole, type HoleView } from "@/lib/black-hole";
import { mountScene } from "./stage-client";
import { trackPointer, trackVisibility } from "./track";

export type BlackHoleOptions = {
  /** 캔버스 크기에 따른 중심과 배율 */
  place: (width: number, height: number) => HoleView;
  stars: number;
  /** 광선 점을 남기는 비율 */
  rayRatio: number;
  /** 마우스에 반응하는 동안 30fps 제한을 풀지 */
  smoothPointer: boolean;
};

/** 소개 첫 화면의 블랙홀 */
const HERO: BlackHoleOptions = { place: placeBlackHole, stars: 260, rayRatio: 1, smoothPointer: true };

/** host 안에 캔버스를 만들어 그린다. 점의 색은 host의 글자색을 따른다. */
export function startBlackHole(host: HTMLElement, reducedMotion: boolean, options: BlackHoleOptions = HERO) {
  const readInk = () => cssRgbToUnit(getComputedStyle(host).color);
  const { place, stars, rayRatio, smoothPointer } = options;
  const step = window.innerWidth < 700 ? 0.1 : 0.078;
  const scene = mountScene(
    host,
    { kind: "hole", reducedMotion, ink: readInk(), step, stars, rayRatio, smoothPointer },
    { onEvent: (event) => void (host.dataset.state = event.type) },
  );

  const relayout = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    scene.send({ type: "size", width, height, dpr, view: place(width, height) });
  };
  const resize = new ResizeObserver(relayout);
  resize.observe(host);
  const unwatchVisibility = trackVisibility(host, scene.send);
  const area = host.parentElement;
  const untrack = area && !reducedMotion ? trackPointer(area, scene.rect, scene.send) : undefined;

  return {
    relayout,
    recolor: () => scene.send({ type: "ink", ink: readInk() }),
    stop: () => {
      resize.disconnect();
      unwatchVisibility();
      untrack?.();
      scene.dispose();
      delete host.dataset.state;
    },
  };
}
