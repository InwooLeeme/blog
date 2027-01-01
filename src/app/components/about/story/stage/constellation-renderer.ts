/**
 * 별자리 그리기. 스크롤 위치에 따라 같은 별들이 다음 장면의 도형으로 옮겨 간다.
 */
import { buildSky, morphStar, sceneTransition, type Point } from "@/lib/constellation";
import { clamp, ease } from "@/lib/easing";
import { wobble } from "@/lib/random";
import { IDLE_INTERVAL, createLoop } from "./loop";
import type { Scene, SceneContext, SceneInit } from "./protocol";

type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function createConstellation(
  { reducedMotion, colors }: Extract<SceneInit, { kind: "constellation" }>,
  { surfaces: [canvas], emit, now }: SceneContext,
): Scene | null {
  const context = canvas.getContext("2d") as Context2D | null;
  if (!context) return null;
  const c = context;

  const { constellations, stars, dust } = buildSky();
  const redStars = constellations.map((c) => new Set(c.lines.filter((l) => l.red).flatMap((l) => l.stars)));

  let { ink, red } = colors;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let position = 0;
  let target = 0;
  let visible = false;
  let caption = "";
  const pointer = { x: -999, y: -999, strength: 0, goal: 0 };

  function draw(timestamp: number) {
    const time = reducedMotion ? 0 : timestamp / 1000;
    const { from, progress } = sceneTransition(position, constellations.length);
    const near = Math.round(position);
    const opacity = Math.round(clamp(1.7 - Math.abs(position - near) * 4) * 50) / 50;
    if (caption !== `${near} ${opacity}`) {
      caption = `${near} ${opacity}`;
      emit({ type: "caption", scene: near, opacity });
    }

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

  const moving = () => Math.abs(target - position) >= 0.002 || pointer.strength >= 0.02 || pointer.goal > 0;
  const loop = createLoop(
    () => {
      position += (target - position) * 0.14;
      pointer.strength += (pointer.goal - pointer.strength) * 0.1;
      draw(now());
    },
    () => (moving() ? 0 : IDLE_INTERVAL),
    () => width > 0 && visible && !reducedMotion,
  );

  /** 멈춰 있어도 지금 상태를 한 번 그린다 */
  const redraw = () => {
    if (!width) return;
    if (reducedMotion) position = Math.round(target);
    draw(now());
    loop.schedule();
  };

  return {
    update: (message) => {
      if (message.type === "size") {
        ({ width, height, dpr } = message);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        redraw();
      } else if (message.type === "goal") {
        target = message.goal;
        // 움직임 줄이기: 장면이 바뀔 때만 정지 그림을 다시 그린다
        if (reducedMotion) {
          if (Math.round(target) !== position) redraw();
        } else loop.wake();
      } else if (message.type === "colors") {
        ({ ink, red } = message.colors);
        if (width) draw(now());
      } else if (message.type === "caption") {
        caption = "";
        redraw();
      } else if (message.type === "pointer") {
        Object.assign(pointer, { x: message.x, y: message.y, goal: message.goal });
        loop.wake();
      } else if (message.type === "visible") {
        visible = message.visible;
        if (visible) loop.schedule();
        else loop.stop();
      }
    },
    stop: loop.stop,
  };
}
