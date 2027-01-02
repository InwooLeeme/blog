/** 장면들을 만들고 메시지를 나눠 준다. Worker 안에서도, 메인 스레드에서도 이 코드가 그린다. */
import { createBlackHole } from "./black-hole-renderer";
import { createConstellation } from "./constellation-renderer";
import type { Scene, SceneContext, SceneInit, StageEvent, StageMessage } from "./protocol";
import { createWatcher } from "./watcher-renderer";

function createScene(init: SceneInit, context: SceneContext): Scene | null {
  if (init.kind === "hole") return createBlackHole(init, context);
  if (init.kind === "constellation") return createConstellation(init, context);
  return createWatcher(init, context);
}

export function createStage(emit: (event: StageEvent) => void) {
  const scenes = new Map<number, Scene>();
  return (message: StageMessage) => {
    if (message.type === "init") {
      const { id, init, surfaces, timeOrigin } = message;
      const offset = performance.timeOrigin - timeOrigin;
      const send: SceneContext["emit"] = (event) => emit({ ...event, id });
      let scene: Scene | null = null;
      try {
        scene = createScene(init, { surfaces, emit: send, now: () => performance.now() + offset });
      } catch {
        scene = null;
      }
      if (scene) scenes.set(id, scene);
      else send({ type: "unsupported" });
    } else if (message.type === "destroy") {
      scenes.get(message.id)?.stop();
      scenes.delete(message.id);
    } else {
      scenes.get(message.id)?.update(message);
    }
  };
}
