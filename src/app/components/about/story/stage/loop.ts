/**
 * 그릴 때가 된 장면만 그리는 반복. interval()은 다음 장까지의 간격(ms)이고, 0이면 화면 갱신마다 그린다.
 * 간격이 길면 타이머로 기다려서 화면 갱신마다 깨어나지 않는다.
 */
export function createLoop(draw: (time: number) => void, interval: () => number, canRun: () => boolean) {
  const hasFrames = typeof requestAnimationFrame === "function";
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastDraw = 0;

  const request = () => {
    timer = undefined;
    frame = hasFrames ? requestAnimationFrame(tick) : Number(setTimeout(() => tick(performance.now()), 16));
  };
  const schedule = () => {
    if (frame || timer !== undefined || !canRun()) return;
    // 화면 갱신 한 번(약 16ms) 앞에서 깨어난다
    const wait = lastDraw + interval() - performance.now() - 20;
    if (wait > 4) timer = setTimeout(request, wait);
    else request();
  };
  function tick(time: number) {
    frame = 0;
    if (!canRun()) return;
    // 갱신 시각의 작은 오차 때문에 한 번 더 기다리지 않도록 여유를 둔다
    if (time - lastDraw >= interval() - 4) {
      lastDraw = time;
      draw(time);
    }
    schedule();
  }
  const stop = () => {
    if (hasFrames) cancelAnimationFrame(frame);
    else clearTimeout(frame);
    clearTimeout(timer);
    frame = 0;
    timer = undefined;
  };
  /** 긴 간격을 기다리는 중에 상태가 바뀌었을 때 */
  const wake = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    schedule();
  };
  return { schedule, wake, stop };
}

/** 멈춰 있는 블랙홀과 별자리는 초당 15장, 나머지는 30장이면 충분하다 */
export const IDLE_INTERVAL = 1000 / 15;
export const FRAME_INTERVAL = 1000 / 30;
