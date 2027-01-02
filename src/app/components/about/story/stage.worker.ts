import type { StageEvent, StageMessage } from "./stage/protocol";
import { createStage } from "./stage/stage";

const stage = createStage((event: StageEvent) => postMessage(event));
addEventListener("message", (event: MessageEvent<StageMessage>) => stage(event.data));
