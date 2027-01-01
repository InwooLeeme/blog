/**
 * 별자리 캔버스. 스크롤 위치에 따라 같은 별들이 다음 장면의 도형으로 옮겨 간다.
 */
import { buildSky, morphStar, readingLine, sceneTransition, storyPosition, type Point } from "@/lib/constellation";
import { clamp, ease } from "@/lib/easing";

const FRAME_INTERVAL = 30;

/** 선을 손으로 그은 듯 흔드는 값 (-0.5 ~ 0.5) */
const wobble = (a: number, b: number) => {
  const v = Math.sin(a * 91.7 + b * 37.3) * 43758.5;
  return v - Math.floor(v) - 0.5;
};

export type ConstellationElements = {
  host: HTMLElement;
  caption: HTMLElement;
  acts: HTMLElement[];
};

export function startConstellation({ host, caption, acts }: ConstellationElements, reducedMotion: boolean) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return { refresh: () => {}, recolor: () => {}, stop: () => {} };
  host.append(canvas);

  const { constellations, stars, dust } = buildSky();
  const redStars = constellations.map((c) => new Set(c.lines.filter((l) => l.red).flatMap((l) => l.stars)));
  const sticky = host.parentElement ?? host;
  // 색은 CSS 변수에서 읽어 두고, 테마가 바뀔 때만 다시 읽는다
  let ink = "";
  let red = "";
  const readColors = () => {
    const style = getComputedStyle(host);
    ink = style.getPropertyValue("--sky-ink").trim();
    red = style.getPropertyValue("--sky-red").trim();
  };
  readColors();

  let width = 0;
  let height = 0;
  let position = 0;
  let frame = 0;
  let visible = false;
  let lastDraw = 0;
  // 스크롤마다 레이아웃을 읽지 않도록 장면 위치를 저장해 둔다
  let sceneMiddles: number[] = [];
  let line = 0;
  const pointer = { x: -999, y: -999, strength: 0, goal: 0 };

  const measure = () => {
    const narrow = window.innerWidth <= 620;
    const offset = parseFloat(getComputedStyle(sticky).top) || 0;
    line = readingLine(window.innerHeight, offset, narrow);
    sceneMiddles = acts.map((act) => {
      const rect = act.getBoundingClientRect();
      return window.scrollY + rect.top + rect.height * (narrow ? 0.28 : 0.5);
    });
  };
  const goal = () => storyPosition(window.scrollY + line, sceneMiddles);

  const stopLoop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const schedule = () => {
    if (!frame && width && visible && !document.hidden) frame = requestAnimationFrame(tick);
  };

  function draw(now: number) {
    const c = context!;
    const time = reducedMotion ? 0 : now / 1000;
    const { from, progress } = sceneTransition(position, constellations.length);
    const near = Math.round(position);
    const text = acts[near]?.dataset.cap ?? "";
    if (caption.textContent !== text) caption.textContent = text;
    caption.style.opacity = String(clamp(1.7 - Math.abs(position - near) * 4));

    c.clearRect(0, 0, width, height);
    const radius = Math.min(width * 0.42, height * 0.38);
    const centerX = width / 2;
    const centerY = height * 0.47;
    const bend = (x: number, y: number): Point => {
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const distance = Math.hypot(dx, dy) + 1;
      const push = (pointer.strength * 900) / (distance + 34);
      return [x + (dx / distance) * push, y + (dy / distance) * push];
    };

    c.fillStyle = ink;
    for (const [x, y, depth] of dust) {
      const [px, py] = bend(x * width, ((((y - position * 0.05 * (0.4 + depth)) % 1) + 1) % 1) * height);
      c.globalAlpha = 0.12 + 0.3 * depth * depth;
      c.beginPath();
      c.arc(px, py, 0.5 + depth * 0.7, 0, 7);
      c.fill();
    }

    const placed = stars.map((_, i) => {
      const [x, y] = morphStar(constellations[from].points[i], constellations[from + 1].points[i], progress, i);
      return bend(centerX + x * radius, centerY + y * radius);
    });

    const scene = constellations[near];
    const amount = clamp(1.5 - Math.abs(position - near) * 6);
    // 초당 세 번 선이 다시 그어진 것처럼 흔들린다
    const boil = reducedMotion ? 1 : Math.floor(time * 3);
    if (amount > 0) {
      c.lineCap = c.lineJoin = "round";
      const total = scene.lines.length;
      scene.lines.forEach((l, i) => {
        const segments = ease(clamp(amount * 1.8 - (i / total) * 0.8)) * (l.stars.length - 1);
        c.strokeStyle = l.red ? red : ink;
        for (const pass of [0, 1]) {
          let rest = segments;
          c.globalAlpha = l.red ? (pass ? 0.55 : 0.95) : pass ? 0.28 : 0.6;
          c.lineWidth = l.red ? (pass ? 1.4 : 2.4) : pass ? 0.8 : 1.3;
          c.beginPath();
          for (let j = 0; j < l.stars.length - 1 && rest > 0; j++, rest--) {
            const a = placed[l.stars[j]];
            const b = placed[l.stars[j + 1]];
            const drawn = Math.min(1, rest);
            const seed = i * 13 + j + pass * 50 + (boil % 4) * 7;
            const ax = a[0] + wobble(seed, 1) * 2;
            const ay = a[1] + wobble(seed, 2) * 2;
            const bx = b[0] + wobble(seed, 3) * 2;
            const by = b[1] + wobble(seed, 4) * 2;
            const ex = ax + (bx - ax) * drawn;
            const ey = ay + (by - ay) * drawn;
            c.moveTo(ax, ay);
            c.quadraticCurveTo((ax + ex) / 2 + wobble(seed, 5) * 4, (ay + ey) / 2 + wobble(seed, 6) * 4, ex, ey);
          }
          c.stroke();
        }
      });
    }

    placed.forEach(([x, y], i) => {
      const star = stars[i];
      const inShape = i < scene.shapeStars;
      const size =
        (inShape ? 2.1 : 1) * star.size * (1 + 0.16 * Math.sin(time * 1.7 + star.phase)) * clamp(radius / 210, 0.7, 1.15);
      c.fillStyle = c.strokeStyle = redStars[near].has(i) && amount > 0.4 ? red : ink;
      c.globalAlpha = inShape ? 1 : 0.45;
      c.beginPath();
      c.arc(x, y, size, 0, 7);
      c.fill();
      if (inShape && star.size > 1.2) {
        c.lineWidth = 0.9;
        c.globalAlpha = 0.7;
        c.beginPath();
        c.moveTo(x - size * 3.4, y);
        c.lineTo(x + size * 3.4, y);
        c.moveTo(x, y - size * 3.4);
        c.lineTo(x, y + size * 3.4);
        c.stroke();
      }
    });
    c.globalAlpha = 1;
  }

  function tick(now: number) {
    frame = 0;
    const target = goal();
    // 움직임 줄이기: 장면이 바뀔 때만 정지 그림을 다시 그린다
    if (reducedMotion) {
      if (Math.round(target) !== position) {
        position = Math.round(target);
        draw(now);
      }
      return;
    }
    const idle = Math.abs(target - position) < 0.002 && pointer.strength < 0.02 && !pointer.goal;
    if (!idle || now - lastDraw >= FRAME_INTERVAL) {
      lastDraw = now;
      position += (target - position) * 0.14;
      pointer.strength += (pointer.goal - pointer.strength) * 0.1;
      draw(now);
    }
    schedule();
  }

  /** 크기나 문구가 바뀌어 지금 그림이 낡았을 때 */
  const refresh = () => {
    measure();
    if (!width) return;
    if (reducedMotion) position = Math.round(goal());
    draw(performance.now());
    schedule();
  };

  const recolor = () => {
    readColors();
    if (width) draw(performance.now());
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  window.addEventListener("scroll", schedule, { passive: true, signal });
  window.addEventListener("resize", measure, { signal });
  document.addEventListener("visibilitychange", () => (document.hidden ? stopLoop() : schedule()), { signal });
  if (!reducedMotion) {
    host.addEventListener(
      "pointermove",
      (event) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;
        pointer.goal = 1;
      },
      { signal },
    );
    host.addEventListener("pointerleave", () => (pointer.goal = 0), { signal });
  }

  const resize = new ResizeObserver(() => {
    width = host.clientWidth;
    height = host.clientHeight;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    refresh();
  });
  resize.observe(host);
  // 본문 높이가 바뀌면 장면 위치만 다시 잰다
  const layout = new ResizeObserver(measure);
  layout.observe(document.body);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else stopLoop();
  });
  intersection.observe(host);

  return {
    refresh,
    recolor,
    stop: () => {
      stopLoop();
      listeners.abort();
      resize.disconnect();
      layout.disconnect();
      intersection.disconnect();
      canvas.remove();
    },
  };
}
