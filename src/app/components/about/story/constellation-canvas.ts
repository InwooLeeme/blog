/**
 * 별자리 캔버스의 화면 쪽. 스크롤 위치가 어느 장면인지 재서 보내고, 캡션 글자를 바꾼다.
 */
import { readingLine, storyPosition } from "@/lib/constellation";
import { readColors } from "./colors";
import { mountScene } from "./stage-client";
import { coalesce, trackPointer, trackVisibility } from "./track";

export type ConstellationElements = {
  host: HTMLElement;
  caption: HTMLElement;
  acts: HTMLElement[];
};

export function startConstellation({ host, caption, acts }: ConstellationElements, reducedMotion: boolean) {
  const sticky = host.parentElement ?? host;
  let shown = -1;
  let opacity = "";
  const writeText = () => {
    const text = acts[shown]?.dataset.cap ?? "";
    if (shown >= 0 && caption.textContent !== text) caption.textContent = text;
  };
  const scene = mountScene(
    host,
    { kind: "constellation", reducedMotion, colors: readColors(host) },
    {
      onEvent: (event) => {
        if (event.type !== "caption") return;
        shown = event.scene;
        writeText();
        const next = String(event.opacity);
        if (next !== opacity) caption.style.opacity = opacity = next;
      },
    },
  );

  // 스크롤마다 레이아웃을 읽지 않도록 장면 위치를 저장해 둔다
  let sceneMiddles: number[] = [];
  let line = 0;
  let sent = -1;
  const sendGoal = () => {
    const goal = storyPosition(window.scrollY + line, sceneMiddles);
    if (goal !== sent) scene.send({ type: "goal", goal: (sent = goal) });
  };
  const measure = () => {
    const narrow = window.innerWidth <= 620;
    const offset = parseFloat(getComputedStyle(sticky).top) || 0;
    line = readingLine(window.innerHeight, offset, narrow);
    sceneMiddles = acts.map((act) => {
      const rect = act.getBoundingClientRect();
      return window.scrollY + rect.top + rect.height * (narrow ? 0.28 : 0.5);
    });
    sendGoal();
  };

  /** 크기나 문구가 바뀌어 지금 그림과 캡션이 낡았을 때 */
  const refresh = () => {
    measure();
    writeText();
    scene.send({ type: "caption" });
  };

  const scroll = coalesce(sendGoal);
  const listeners = new AbortController();
  const { signal } = listeners;
  window.addEventListener("scroll", scroll.request, { passive: true, signal });
  window.addEventListener("resize", measure, { signal });

  const resize = new ResizeObserver(() => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    measure();
    scene.send({ type: "size", width, height, dpr });
  });
  resize.observe(host);
  // 본문 높이가 바뀌면 장면 위치만 다시 잰다
  const layout = new ResizeObserver(measure);
  layout.observe(document.body);
  const unwatchVisibility = trackVisibility(host, scene.send);
  const untrack = reducedMotion ? undefined : trackPointer(host, scene.rect, scene.send);

  return {
    refresh,
    recolor: () => scene.send({ type: "colors", colors: readColors(host) }),
    stop: () => {
      listeners.abort();
      scroll.cancel();
      resize.disconnect();
      layout.disconnect();
      unwatchVisibility();
      untrack?.();
      scene.dispose();
    },
  };
}
