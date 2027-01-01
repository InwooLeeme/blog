/**
 * 광선 계산은 한 번만 한다. 두 블랙홀 캔버스가 Worker 하나의 결과를 나눠 쓰고, 페이지를 다시 열 때도 재사용한다.
 */
type Subscriber = { ready: (rays: Float32Array) => void; fail: () => void };

let cache: Float32Array | null = null;
let worker: Worker | null = null;
const waiting = new Set<Subscriber>();

function shutDown() {
  worker?.terminate();
  worker = null;
}

function finish(notify: (subscriber: Subscriber) => void) {
  shutDown();
  waiting.forEach(notify);
  waiting.clear();
}

function run() {
  const fail = () => finish((s) => s.fail());
  try {
    worker = new Worker(new URL("./black-hole.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<Float32Array>) => {
      cache = event.data;
      finish((s) => s.ready(event.data));
    };
    worker.onerror = fail;
    worker.postMessage(window.innerWidth < 700 ? 0.1 : 0.078);
  } catch {
    fail();
  }
}

/** 반환값은 요청 취소. 기다리는 곳이 없어지면 Worker도 끈다. */
export function requestRays(ready: Subscriber["ready"], fail: Subscriber["fail"]): () => void {
  let cancelled = false;
  const subscriber: Subscriber = { ready, fail };
  if (cache) {
    const rays = cache;
    queueMicrotask(() => {
      if (!cancelled) ready(rays);
    });
  } else {
    waiting.add(subscriber);
    if (!worker) run();
  }
  return () => {
    cancelled = true;
    waiting.delete(subscriber);
    if (waiting.size === 0) shutDown();
  };
}
