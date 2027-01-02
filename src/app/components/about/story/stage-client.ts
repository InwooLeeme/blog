/**
 * 그리기 Worker와의 연결. 장면마다 캔버스를 만들어 Worker에 넘기고, 못 쓰는 브라우저에서는
 * 같은 그리기 코드를 받아 메인 스레드에서 돌린다. 장면이 하나도 없으면 Worker를 끝낸다.
 */
import type { SceneEvent, SceneInit, SceneUpdate, StageEvent, StageMessage } from "./stage/protocol";

type Mounted = {
  init: SceneInit;
  host: HTMLElement;
  count: number;
  canvases: HTMLCanvasElement[];
  /** 종류별 마지막 메시지. 메인 스레드에서 다시 만들 때 보낸다. */
  latest: Map<SceneUpdate["type"], SceneUpdate>;
  inWorker: boolean;
  onEvent: (event: SceneEvent) => void;
};

const mounted = new Map<number, Mounted>();
let nextId = 1;
let worker: Worker | null = null;
let workerBroken = false;
let local: Promise<(message: StageMessage) => void> | null = null;

const canUseWorker = () =>
  !workerBroken && typeof Worker === "function" && "transferControlToOffscreen" in HTMLCanvasElement.prototype;

const handleEvent = ({ id, ...event }: StageEvent) => {
  const scene = mounted.get(id);
  if (!scene) return;
  if (event.type !== "unsupported") scene.onEvent(event);
  else if (scene.inWorker) moveToMain(id, scene);
  else removeCanvases(scene);
};

function startWorker() {
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./stage.worker.ts", import.meta.url), { type: "module" });
  } catch {
    workerBroken = true;
    return null;
  }
  worker.onmessage = (event: MessageEvent<StageEvent>) => handleEvent(event.data);
  worker.onerror = () => {
    workerBroken = true;
    mounted.forEach((scene, id) => {
      if (scene.inWorker) moveToMain(id, scene);
    });
    stopWorker();
  };
  return worker;
}

function stopWorker() {
  worker?.terminate();
  worker = null;
}

function post(scene: Mounted, message: StageMessage, transfer: Transferable[] = []) {
  if (scene.inWorker) worker?.postMessage(message, transfer);
  else {
    local ??= import("./stage/stage").then(({ createStage }) => createStage(handleEvent));
    local.then((stage) => stage(message)).catch(() => {});
  }
}

function removeCanvases(scene: Mounted) {
  scene.canvases.forEach((canvas) => canvas.remove());
  scene.canvases = [];
}

/** 캔버스를 새로 만들어 장면을 연다. 넘긴 캔버스는 되돌려 받을 수 없어서 늘 새로 만든다. */
function open(id: number, scene: Mounted) {
  removeCanvases(scene);
  scene.canvases = Array.from({ length: scene.count }, () => document.createElement("canvas"));
  scene.host.append(...scene.canvases);
  const timeOrigin = performance.timeOrigin;
  if (scene.inWorker && startWorker()) {
    try {
      const surfaces = scene.canvases.map((canvas) => canvas.transferControlToOffscreen());
      post(scene, { type: "init", id, init: scene.init, surfaces, timeOrigin }, surfaces);
      return;
    } catch {
      moveToMain(id, scene);
      return;
    }
  }
  scene.inWorker = false;
  post(scene, { type: "init", id, init: scene.init, surfaces: scene.canvases, timeOrigin });
}

function moveToMain(id: number, scene: Mounted) {
  worker?.postMessage({ type: "destroy", id } satisfies StageMessage);
  scene.inWorker = false;
  open(id, scene);
  scene.latest.forEach((update) => post(scene, { ...update, id }));
}

export function mountScene(
  host: HTMLElement,
  init: SceneInit,
  { canvases = 1, onEvent }: { canvases?: number; onEvent: (event: SceneEvent) => void },
) {
  const id = nextId++;
  const scene: Mounted = { init, host, count: canvases, canvases: [], latest: new Map(), inWorker: canUseWorker(), onEvent };
  mounted.set(id, scene);
  open(id, scene);
  return {
    /** 화면 좌표를 재는 기준 캔버스 */
    rect: () => (scene.canvases[0] ?? host).getBoundingClientRect(),
    send: (update: SceneUpdate) => {
      if (update.type !== "caption") scene.latest.set(update.type, update);
      post(scene, { ...update, id });
    },
    dispose: () => {
      post(scene, { type: "destroy", id });
      removeCanvases(scene);
      mounted.delete(id);
      if (mounted.size === 0) stopWorker();
    },
  };
}
