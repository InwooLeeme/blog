/** 화면에서 재는 것들: 보임 여부, 포인터. 메시지는 화면 갱신당 한 번 이하로 보낸다. */
import type { SceneUpdate } from "./stage/protocol";

export function coalesce(run: () => void) {
  let frame = 0;
  return {
    request: () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        run();
      });
    },
    cancel: () => cancelAnimationFrame(frame),
  };
}

/** 화면 안에 있고 탭이 보일 때만 그리게 한다 */
export function trackVisibility(host: Element, send: (update: SceneUpdate) => void) {
  let onScreen = false;
  const report = () => send({ type: "visible", visible: onScreen && !document.hidden });
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    report();
  });
  intersection.observe(host);
  document.addEventListener("visibilitychange", report);
  return () => {
    intersection.disconnect();
    document.removeEventListener("visibilitychange", report);
  };
}

export function trackPointer(area: HTMLElement, rect: () => DOMRect, send: (update: SceneUpdate) => void) {
  const pointer = { clientX: 0, clientY: 0, x: -999, y: -999, goal: 0 };
  const flush = coalesce(() => {
    if (pointer.goal) {
      const box = rect();
      pointer.x = pointer.clientX - box.left;
      pointer.y = pointer.clientY - box.top;
    }
    send({ type: "pointer", x: pointer.x, y: pointer.y, goal: pointer.goal });
  });
  const listeners = new AbortController();
  const { signal } = listeners;
  area.addEventListener(
    "pointermove",
    (event) => {
      pointer.clientX = event.clientX;
      pointer.clientY = event.clientY;
      pointer.goal = 1;
      flush.request();
    },
    { signal },
  );
  area.addEventListener(
    "pointerleave",
    () => {
      pointer.goal = 0;
      flush.request();
    },
    { signal },
  );
  return () => {
    listeners.abort();
    flush.cancel();
  };
}
