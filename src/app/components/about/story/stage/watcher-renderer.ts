/**
 * 언덕에 앉아 블랙홀을 바라보는 사람. 부위마다 점묘 그림을 세 장씩 미리 그려 두고,
 * 매 장면에는 이미지를 돌려 붙이기만 한다. 움직이지 않는 언덕은 뒤의 캔버스에 따로 그린다.
 */
import { clamp } from "@/lib/easing";
import { createRandom, wobble } from "@/lib/random";
import {
  PARTS,
  dotLight,
  forEachDot,
  insidePolygon,
  partBox,
  ridgeHeight,
  windStrength,
  type EndLayout,
  type Part,
  type PartName,
} from "@/lib/watcher";
import { FRAME_INTERVAL, createLoop } from "./loop";
import type { Scene, SceneContext, SceneInit, Surface } from "./protocol";

/** 점 찍기를 한 번에 이만큼만 하고 차례를 넘긴다 */
const WORK_SLICE = 6;

type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Dot = [x: number, y: number, alpha: number, size: number];
type Sprite = { dots: Dot[]; box: [number, number, number, number]; images: Surface[] };

/** 화면에 붙이지 않고 그려 두는 캔버스. Worker에는 document가 없다. */
function createLayer(width: number, height: number): Surface {
  if (typeof document === "undefined") return new OffscreenCanvas(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function createWatcher(
  { reducedMotion, colors, narrow }: Extract<SceneInit, { kind: "watcher" }>,
  { surfaces: [ground, canvas], emit, now }: SceneContext,
): Scene | null {
  const context = canvas.getContext("2d") as Context2D | null;
  const groundContext = ground.getContext("2d") as Context2D | null;
  if (!context || !groundContext) return null;
  const c = context;
  const g = groundContext;

  let { ink, paper } = colors;
  let scene: EndLayout | null = null;
  let dpr = 1;
  let paintedScale = 0;
  let blades: { x: number; y: number; length: number; lean: number; phase: number; front: boolean; level: number }[] = [];
  let readyAt = 0;
  let visible = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** 지난 장면에서 먼지를 찍은 자리 (x, y의 나열) */
  let drawn: number[] = [];
  const pointer = { x: 0, y: 0, strength: 0, goal: 0 };

  const names = Object.keys(PARTS) as PartName[];
  const sprites = {} as Record<PartName, Sprite>;
  const density = (narrow ? 150 : 212) ** 2 * 0.8;
  const random = createRandom(31);

  function* stipple(name: PartName) {
    const part: Part = PARTS[name];
    const box = partBox(part);
    const [x0, y0, w, h] = box;
    const dots: Dot[] = [];
    const count = Math.round(w * h * density);
    for (let i = 0; i < count; i++) {
      if (i % 700 === 699) yield;
      const x = x0 + random() * w;
      const y = y0 + random() * h;
      if (!insidePolygon(part.polygon, x, y)) continue;
      const light = dotLight(part, x, y);
      if (random() < light * 1.15) dots.push([x, y, Math.min(1, 0.45 + light * 0.7), random()]);
    }
    sprites[name] = { dots, box, images: [] };
  }

  function paint(name: PartName) {
    const sprite = sprites[name];
    const { polygon }: Part = PARTS[name];
    const [x0, y0, w, h] = sprite.box;
    const unit = scene!.unit;
    sprite.images = [0, 1, 2].map((k) => {
      const image = createLayer(Math.ceil(w * unit * dpr), Math.ceil(h * unit * dpr));
      const g = image.getContext("2d") as Context2D;
      g.scale(unit * dpr, unit * dpr);
      g.translate(-x0, -y0);
      // 안쪽을 바탕색으로 채워 뒤의 점을 가린다
      g.fillStyle = paper;
      g.beginPath();
      polygon.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.fill();
      g.fillStyle = ink;
      for (const [x, y, alpha, size] of sprite.dots) {
        const jitter = (wobble(x * 50 + k, y * 50) * 0.9) / unit;
        g.globalAlpha = alpha;
        g.beginPath();
        g.arc(x + jitter, y + jitter * 0.6, (0.55 + size * 0.75) / unit, 0, 7);
        g.fill();
      }
      return image;
    });
  }

  function paintGround() {
    const s = scene!;
    const noise = createRandom(41);
    ground.width = s.width * dpr;
    ground.height = s.height * dpr;
    g.scale(dpr, dpr);
    g.fillStyle = paper;
    g.beginPath();
    g.moveTo(0, s.height);
    for (let x = 0; x <= s.width + 6; x += 6) g.lineTo(x, ridgeHeight(x, s));
    g.lineTo(s.width, s.height);
    g.fill();
    g.fillStyle = ink;
    for (let i = 0; i < s.width * 9; i++) {
      const x = noise() * s.width;
      const depth = -Math.log(noise() + 1e-4) * 9;
      const lit = 0.3 + 0.7 * Math.exp(-(((x - s.x) / (s.width * 0.3)) ** 2));
      if (noise() > lit * (depth < 5 ? 1 : 0.5)) continue;
      g.globalAlpha = (0.25 + 0.6 * noise()) * lit * Math.exp(-depth / 34);
      g.beginPath();
      g.arc(x, ridgeHeight(x, s) + depth, 0.5 + noise() * 0.7, 0, 7);
      g.fill();
    }
  }

  function growGrass() {
    const s = scene!;
    const noise = createRandom(43);
    blades = Array.from({ length: Math.round(s.width * 0.95) }, () => {
      const x = noise() * (s.width + 40) - 20;
      const front = noise() < 0.45;
      const near = Math.exp(-(((x - s.x) / (s.width * 0.28)) ** 2));
      return {
        x,
        y: ridgeHeight(x, s) + (front ? 2 + noise() * 9 : noise() * 2),
        length: (6 + noise() ** 2 * 17) * (s.width < 620 ? 0.8 : 1) * (0.65 + 0.35 * near),
        lean: (noise() - 0.5) * 0.5,
        phase: noise() * 9,
        front,
        level: Math.min(2, Math.floor(noise() * 1.6 + near * 1.5)),
      };
    });
  }

  /**
   * 점선으로 그린 풀. 바람이 지나간 순서대로 눕는다.
   * 곡선 천여 개를 setLineDash로 그으면 느려서, 곡선 위의 점을 직접 찍고 농도별로 한 번에 칠한다.
   */
  function drawGrass(front: boolean, time: number, fade: number) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = ink;
    for (const level of [0, 1, 2]) {
      // 선 굵기와 같은 넓이의 네모 점
      const size = [1, 1.15, 1.35][level] * 0.89;
      c.globalAlpha = fade * [0.26, 0.48, 0.78][level];
      c.beginPath();
      for (const b of blades) {
        if (b.front !== front || b.level !== level) continue;
        const wind = reducedMotion ? 0.35 : windStrength(b.x, time) + 0.07 * Math.sin(time * 3.1 + b.phase);
        forEachDot(
          [b.x, b.y],
          [b.x + b.length * b.lean * 0.4, b.y - b.length * 0.6],
          [b.x + b.length * (b.lean + wind * 0.85), b.y - b.length * (1 - 0.3 * wind * wind)],
          2.5,
          (x, y) => c.rect(x - size / 2, y - size / 2, size, size),
        );
      }
      c.fill();
    }
    c.globalAlpha = fade;
  }

  const strandRandom = createRandom(47);
  const strands = Array.from({ length: 58 }, () => {
    const u = strandRandom();
    return {
      angle: -2.75 + u * 3.75,
      radius: 0.93 + strandRandom() * 0.1,
      length: 0.45 + strandRandom() * 0.5,
      loose: strandRandom(),
      late: u * 0.5,
    };
  });

  /** 머리카락 가닥. 머리에 붙은 좌표에서 그린다 */
  function drawHair(time: number, fade: number) {
    c.lineCap = "round";
    c.setLineDash([0, 0.0105]);
    c.lineWidth = 0.0088;
    c.strokeStyle = ink;
    c.globalAlpha = fade * 0.62;
    c.beginPath();
    const on = (angle: number, k: number) => [Math.cos(angle) * 0.148 * k, -0.158 + Math.sin(angle) * 0.155 * k];
    for (const s of strands) {
      const wind = reducedMotion ? 0.35 : windStrength(scene!.x, time - s.late) + 0.08 * Math.sin(time * 3.7 + s.loose * 9);
      const lift = (0.05 + 0.25 * Math.min(1, wind)) * (0.4 + s.loose * 0.8);
      const [ax, ay] = on(s.angle, s.radius);
      const [bx, by] = on(s.angle + s.length * 0.55, s.radius + lift * 0.25);
      const [ex, ey] = on(s.angle + s.length, s.radius + lift);
      c.moveTo(ax, ay);
      c.quadraticCurveTo(bx, by, ex + 0.05 * wind * s.loose, ey - 0.012 * wind);
    }
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = fade;
  }

  const dustRandom = createRandom(53);
  const dust = Array.from({ length: 34 }, (_, i) => ({
    start: i / 34,
    x: dustRandom() * 2 - 1,
    speed: 0.5 + dustRandom(),
    size: dustRandom(),
  }));

  /** 언덕에서 떠올라 블랙홀로 끌려가는 먼지 */
  function drawDust(time: number, fade: number) {
    const s = scene!;
    c.fillStyle = ink;
    for (const d of dust) {
      const q = (d.start + time * 0.035 * d.speed) % 1;
      const pulled = q * q;
      const startX = s.x + d.x * s.width * 0.3;
      const startY = ridgeHeight(startX, s);
      const swirl = q * 3.4 * (d.x < 0 ? 1 : -1);
      const arc = Math.sin(q * Math.PI);
      const radius = arc * s.holeScale * 1.6;
      const blow = windStrength(startX, time) * 26 * arc * (1 - q);
      c.globalAlpha = fade * arc * 0.75;
      const x = startX + (s.x - startX) * pulled + blow + Math.cos(swirl) * radius;
      const y = startY + (s.holeY - startY) * pulled + Math.sin(swirl) * radius * 0.5;
      drawn.push(x, y);
      c.beginPath();
      c.arc(x, y, 0.6 + d.size * 0.9, 0, 7);
      c.fill();
    }
    c.globalAlpha = fade;
  }

  /** 움직이는 것이 지나가는 곳만 지운다: 사람 둘레, 풀이 난 띠, 지난 먼지 자리 */
  function erase(s: EndLayout, originX: number, originY: number) {
    c.clearRect(originX - s.unit * 1.5, originY - s.unit * 1.6, s.unit * 3, s.unit * 1.8);
    c.clearRect(0, s.ground - 48, s.width, s.height * 0.035 + 80);
    for (let i = 0; i < drawn.length; i += 2) c.clearRect(drawn[i] - 3, drawn[i + 1] - 3, 6, 6);
    drawn = [];
  }

  /** 점을 다 찍기 전에는 언덕만 보인다 */
  function draw(timestamp: number) {
    const s = scene;
    if (!s || !readyAt) return;
    const time = reducedMotion ? 0 : timestamp / 1000;
    pointer.strength += (pointer.goal - pointer.strength) * 0.07;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalAlpha = 1;
    const originX = s.x;
    const originY = ridgeHeight(s.x, s) + 2;
    erase(s, originX, originY);

    const fade = reducedMotion ? 1 : clamp((timestamp - readyAt) / 900);
    const variant = Math.floor(time * 3.5) % 3;
    const breath = Math.sin(time * 1.25);
    const look = pointer.strength * clamp((pointer.x - originX) / (s.width * 0.35), -1, 1);
    const up = pointer.strength * clamp((originY - s.unit - pointer.y) / (s.height * 0.4), -1, 1);
    const base = () => c.setTransform(dpr * s.unit, 0, 0, dpr * s.unit, originX * dpr, originY * dpr);
    const body = () => {
      base();
      c.translate(0, -0.006 * breath);
      c.rotate(look * 0.018);
    };
    const put = (name: PartName, k: number, rotation = 0, scaleX = 1, scaleY = 1) => {
      const { joint }: Part = PARTS[name];
      const sprite = sprites[name];
      c.translate(joint[0], joint[1]);
      c.rotate(rotation);
      c.scale(scaleX, scaleY);
      c.drawImage(sprite.images[k], ...sprite.box);
    };

    c.globalAlpha = fade;
    if (!reducedMotion) drawDust(time, fade);
    drawGrass(false, time, fade);
    base();
    put("tripod", variant);
    base();
    put("tube", variant, -0.86 + Math.sin(time * 0.3) * 0.02);
    base();
    put("legLeft", variant);
    base();
    put("legRight", (variant + 1) % 3);
    body();
    put("torso", variant, 0, 1 + 0.007 * breath, 1 + 0.01 * breath);
    body();
    put("hood", (variant + 1) % 3);
    body();
    const tilt = look * 0.1 + Math.sin(time * 0.37) * 0.018 + 0.012 * windStrength(originX, time);
    put("head", variant, tilt, 1, 1 - 0.03 * Math.max(0, up));
    drawHair(time, fade);
    drawGrass(true, time, fade);
    c.globalAlpha = 1;
  }

  const loop = createLoop(
    () => draw(now()),
    () => FRAME_INTERVAL,
    () => visible && !reducedMotion && readyAt > 0,
  );

  /** 크기나 글의 높이가 바뀐 경우. 점 위치는 다시 계산하지 않고, 사람 크기가 바뀔 때만 다시 그려 둔다. */
  const resize = (next: EndLayout, nextDpr: number) => {
    if (!next.width || !next.height) return;
    if (scene && nextDpr === dpr && next.width === scene.width && next.height === scene.height && next.ground === scene.ground) return;
    scene = next;
    dpr = nextDpr;
    canvas.width = next.width * dpr;
    canvas.height = next.height * dpr;
    drawn = [];
    growGrass();
    paintGround();
    if (readyAt && paintedScale !== next.unit * dpr) {
      names.forEach(paint);
      paintedScale = next.unit * dpr;
    }
    draw(now());
    loop.schedule();
  };

  const jobs = names.map(stipple);
  const stippleSlice = () => {
    const end = performance.now() + WORK_SLICE;
    while (jobs.length && performance.now() < end) if (jobs[0].next().done) jobs.shift();
    if (jobs.length) timer = setTimeout(stippleSlice);
    else paintNext(0);
  };
  /** 부위 그림은 하나씩 나눠 그린다 */
  const paintNext = (index: number) => {
    // 크기를 아직 못 받았으면 조금 뒤에 이어서 한다
    if (!scene) {
      timer = setTimeout(paintNext, 50, index);
      return;
    }
    if (index < names.length) {
      paint(names[index]);
      timer = setTimeout(paintNext, 0, index + 1);
      return;
    }
    readyAt = now();
    paintedScale = scene.unit * dpr;
    emit({ type: "ready" });
    draw(readyAt);
    loop.schedule();
  };
  timer = setTimeout(stippleSlice);

  return {
    update: (message) => {
      if (message.type === "size") {
        if (message.layout) resize(message.layout, message.dpr);
      } else if (message.type === "colors") {
        ({ ink, paper } = message.colors);
        if (!scene) return;
        paintGround();
        if (readyAt) names.forEach(paint);
        draw(now());
      } else if (message.type === "pointer") {
        Object.assign(pointer, { x: message.x, y: message.y, goal: message.goal });
      } else if (message.type === "visible") {
        visible = message.visible;
        if (visible) loop.schedule();
        else loop.stop();
      }
    },
    stop: () => {
      loop.stop();
      clearTimeout(timer);
    },
  };
}
