/**
 * 바라보는 사람 캔버스의 화면 쪽. 뒤의 언덕 캔버스와 앞의 움직이는 캔버스를 만든다.
 */
import type { EndLayout } from "@/lib/watcher";
import { readColors } from "./colors";
import { mountScene } from "./stage-client";
import { trackPointer, trackVisibility } from "./track";

export function startWatcher(host: HTMLElement, layout: () => EndLayout, reducedMotion: boolean) {
  const scene = mountScene(
    host,
    { kind: "watcher", reducedMotion, colors: readColors(host), narrow: window.innerWidth < 620 },
    { canvases: 2, onEvent: (event) => void (host.dataset.state = event.type) },
  );

  const relayout = () => {
    const next = layout();
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    if (next.width && next.height) scene.send({ type: "size", width: next.width, height: next.height, dpr, layout: next });
  };
  const unwatchVisibility = trackVisibility(host, scene.send);
  const area = host.parentElement;
  const untrack = area && !reducedMotion ? trackPointer(area, scene.rect, scene.send) : undefined;

  return {
    relayout,
    recolor: () => scene.send({ type: "colors", colors: readColors(host) }),
    stop: () => {
      unwatchVisibility();
      untrack?.();
      scene.dispose();
      delete host.dataset.state;
    },
  };
}
