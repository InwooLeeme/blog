import { traceBlackHole } from "@/lib/black-hole";

addEventListener("message", (event: MessageEvent<number>) => {
  const rays = traceBlackHole(event.data);
  postMessage(rays, { transfer: [rays.buffer] });
});
