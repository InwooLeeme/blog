import { hashUnit } from "./star-atlas.ts";

/** 별 하나 — 발행 순서대로 [x, y, 밝은 별인지, 시리즈 번호(없으면 -1)] */
export type SkyStar = [x: number, y: number, bright: 0 | 1, series: number];
export type SkyData = { stars: SkyStar[]; series: { name: string; hue: number }[] };

const INTRO_MS = 2600;
const LIGHT_MS = 520;
const LINE_MS = 420;
const MARGIN = 48;
/** 가만히 있을 때는 별빛이 7초에 한 번 천천히 숨 쉬는 것뿐이라 초당 12번이면 같은 모습이다 */
const IDLE_FRAME_MS = 1000 / 12;

/** n번째 별이 켜지는 시각. 처음은 천천히, 최근으로 올수록 빨라진다. */
export function lightAt(index: number, count: number): number {
  return count < 2 ? 0 : INTRO_MS * (index / (count - 1)) ** 0.75;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const move = (x: number, y: number) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
const color = (hue: number, l: number, c: number, a = 1) => `oklch(${l} ${c} ${hue} / ${a})`;

function layer(width: number, height: number, scale: number, paint: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const g = canvas.getContext("2d")!;
  g.scale(scale, scale);
  paint(g);
  return canvas;
}

function glowSprite(hue: number) {
  return layer(64, 64, 2, (g) => {
    const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fill.addColorStop(0, color(hue, 0.98, 0.02, 0.95));
    fill.addColorStop(0.12, color(hue, 0.88, 0.09, 0.6));
    fill.addColorStop(0.4, color(hue, 0.7, 0.13, 0.16));
    fill.addColorStop(1, color(hue, 0.6, 0.13, 0));
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 64);
  });
}

/** 여덟 갈래 별빛 */
function raySprite(hue: number) {
  return layer(64, 64, 2, (g) => {
    g.fillStyle = color(hue, 0.97, 0.03);
    g.beginPath();
    for (let k = 0; k < 16; k++) {
      const length = 32 * (k % 2 ? 0.11 : k % 4 ? 0.4 : 1);
      const angle = (k * Math.PI) / 8;
      g.lineTo(32 + Math.sin(angle) * length, 32 - Math.cos(angle) * length);
    }
    g.fill();
  });
}

/**
 * 홈 배너의 밤하늘. SVG 성도 뒤에서 별빛·성운·별자리 선을 그리고, 링크와 제목은 SVG가 계속 맡는다.
 * 별은 발행 순서대로 켜지고, 시리즈에 마우스를 올리면 그 별자리만 밝아진다.
 */
export function startLivingSky(canvas: HTMLCanvasElement, svg: SVGSVGElement, banner: HTMLElement, data: SkyData) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const { stars, series } = data;
  const small = window.innerWidth < 640;
  const sprites = series.map((s) => glowSprite(s.hue));
  const plain = glowSprite(225);
  // 켜지는 별이 처음 필요로 할 때 만들어, 시작하는 순간에 일이 몰리지 않게 한다
  const rays = new Map<number, HTMLCanvasElement>();
  const rayOf = (id: number) => {
    const made = rays.get(id) ?? raySprite(id < 0 ? 225 : series[id].hue);
    rays.set(id, made);
    return made;
  };
  const lineColors = series.map((s) => color(s.hue, 0.82, 0.1));
  const grain = layer(128, 128, 1, (g) => {
    const pixels = g.createImageData(128, 128);
    for (let i = 3; i < pixels.data.length; i += 4) pixels.data[i] = Math.random() * 14;
    g.putImageData(pixels, 0, 0);
  });
  const paths = series.map((_, id) => stars.flatMap((s, i) => (s[3] === id ? [i] : [])));

  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
  let svgAt = "";
  let width = 0;
  let height = 0;
  let map = { scale: 1, x: 0, y: 0 };
  let dpr = 0;
  /** 카메라가 멈춰 있는 동안 배경 세 장을 한 장으로 합쳐 둔 것 */
  let merged: HTMLCanvasElement | null = null;
  let mergedAt = "";
  /** 성운과 가장 먼 별 — 거의 같이 움직여 한 장에 그린다 */
  let far: HTMLCanvasElement | null = null;
  let dust: HTMLCanvasElement[] = [];
  /** 배경은 무거워서 한 프레임에 한 장씩 만든다. 처음에는 투명하게 시작하므로 늦게 떠도 티가 나지 않는다. */
  let jobs: (() => void)[] = [];

  // 최신 글을 알리는 고리. 작은 요소의 크기와 투명도만 바꾸므로 캔버스를 다시 그리지 않는다.
  const ring = document.createElement("div");
  ring.className = "living-sky__ring";
  ring.append(document.createElement("i"));
  canvas.after(ring);

  const resize = () => {
    svg.style.transform = svgAt = "";
    const box = banner.getBoundingClientRect();
    const matrix = svg.getScreenCTM();
    if (!matrix || !box.width || (box.width === width && box.height === height && dpr === pixelRatio())) return;
    width = box.width;
    height = box.height;
    map = { scale: matrix.a, x: matrix.e - box.left, y: matrix.f - box.top };
    dpr = pixelRatio();
    const newest = stars[stars.length - 1];
    if (newest) {
      ring.style.left = `${map.x + newest[0] * map.scale}px`;
      ring.style.top = `${map.y + newest[1] * map.scale}px`;
    }
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const w = width + MARGIN * 2;
    const h = height + MARGIN * 2;
    far = null;
    dust = [];
    merged = null;
    mergedAt = "";
    let clouds: HTMLCanvasElement;
    let nebula: HTMLCanvasElement;
    let farDust: HTMLCanvasElement;
    const paintClouds = () => {
      clouds = layer(w, h, 0.25, (g) => {
      g.globalCompositeOperation = "lighter";
      const cloud = (x: number, y: number, r: number, hue: number, a: number) => {
        const fill = g.createRadialGradient(x, y, 0, x, y, r);
        fill.addColorStop(0, color(hue, 0.55, 0.13, a));
        fill.addColorStop(1, color(hue, 0.4, 0.13, 0));
        g.fillStyle = fill;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      };
      // 은하수 — 오른쪽 위로 흐르는 띠
      for (let i = 0; i < 34; i++) {
        const t = hashUnit(`milky:${i}:t`);
        const spread = (hashUnit(`milky:${i}:s`) - 0.5) * h * 0.5;
        cloud(w * (0.25 + t * 0.8), h * (0.95 - t * 0.75) + spread, h * (0.18 + hashUnit(`milky:${i}:r`) * 0.32), 245 + hashUnit(`milky:${i}:h`) * 60, 0.1);
      }
      // 시리즈마다 별자리를 감싸는 성운
      for (const [id, path] of paths.entries()) {
        for (const i of path) {
          // 별마다 크기와 자리가 다른 구름 세 겹 — 한 점에 몰려도 둥근 얼룩으로 보이지 않는다
          for (let k = 0; k < 3; k++) {
            const at = (key: string) => hashUnit(`cloud:${i}:${k}:${key}`) - 0.5;
            const x = MARGIN + map.x + (stars[i][0] + at("x") * 230) * map.scale;
            const y = MARGIN + map.y + (stars[i][1] + at("y") * 130) * map.scale;
            cloud(x, y, (75 + at("r") * 90) * map.scale + 20, series[id].hue + at("h") * 30, 0.5 / Math.max(6, path.length * 1.6));
          }
        }
      }
    });
    };
    const paintNebula = () => {
      // 작게 그린 구름을 키우면 색 단계가 격자로 보여, 화면 크기로 옮기며 아주 약한 알갱이를 섞는다
      nebula = layer(w, h, 1, (g) => {
        g.imageSmoothingQuality = "high";
        g.filter = "blur(6px)";
        g.drawImage(clouds, 0, 0, w, h);
        g.filter = "none";
        g.globalCompositeOperation = "destination-out";
        g.fillStyle = g.createPattern(grain, "repeat")!;
        g.fillRect(0, 0, w, h);
      });
    };
    const paintFar = () => {
      far = layer(w, h, dpr, (g) => {
        g.globalCompositeOperation = "lighter";
        g.drawImage(nebula, 0, 0, w, h);
        g.drawImage(farDust, 0, 0, w, h);
      });
    };
    const paintDust = (depth: number) =>
      layer(w, h, dpr, (g) => {
        const count = Math.round(((w * h) / 1000) * [1.1, 0.5, 0.11][depth]);
        for (let i = 0; i < count; i++) {
          const at = (key: string) => hashUnit(`dust:${depth}:${i}:${key}`);
          // 절반은 은하수 띠를 따라 모인다
          const t = at("x");
          const band = i % 2 ? h * (0.95 - t * 0.75) + (at("y") + at("z") - 1) * h * 0.38 : at("y") * h;
          g.globalAlpha = 0.22 + at("a") * 0.6;
          g.fillStyle = color(at("h") < 0.2 ? 70 : 240, 0.95, 0.04);
          g.beginPath();
          g.arc(i % 2 ? w * (0.25 + t * 0.8) : t * w, band, 0.35 + depth * 0.28 + at("r") * 0.4, 0, 7);
          g.fill();
        }
      });
    jobs = [paintClouds, paintNebula, () => { farDust = paintDust(0); }, paintFar, () => { dust[0] = paintDust(1); }, () => { dust[1] = paintDust(2); }];
  };

  const target = { x: 0, y: 0 };
  const camera = { x: 0, y: 0 };
  const focus = series.map(() => 0);
  let anyFocus = 0;
  let active = -1;
  let interactive = 0;
  let meteor: { x: number; y: number; angle: number; born: number } | null = null;
  let nextMeteor = INTRO_MS + 1800;
  let clock = 0;
  let last = 0;
  let raf = 0;
  let visible = true;

  const paintBackdrop = (g: CanvasRenderingContext2D) => {
    const shift = (image: HTMLCanvasElement, depth: number, alpha: number) => {
      g.globalAlpha = alpha;
      g.drawImage(image, -MARGIN - camera.x * depth, -MARGIN - camera.y * depth, width + MARGIN * 2, height + MARGIN * 2);
    };
    if (far) shift(far, 6, clamp(clock / 1600) * (1 - anyFocus * 0.3));
    dust.forEach((image, i) => shift(image, [12, 26][i], clamp(clock / 700) * [0.9, 1][i]));
  };

  const draw = (dt: number) => {
    const ease = 1 - Math.exp(-dt / 260);
    camera.x += (target.x - camera.x) * ease;
    camera.y += (target.y - camera.y) * ease;
    const fade = 1 - Math.exp(-dt / 140);
    for (let i = 0; i < focus.length; i++) focus[i] += ((i === active ? 1 : 0) - focus[i]) * fade;
    anyFocus += ((active >= 0 ? 1 : 0) - anyFocus) * fade;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    const key = `${camera.x.toFixed(2)},${camera.y.toFixed(2)},${anyFocus.toFixed(2)}`;
    const still = clock > INTRO_MS && !jobs.length && key === mergedAt;
    if (still && merged) {
      ctx.drawImage(merged, 0, 0, width, height);
    } else {
      paintBackdrop(ctx);
      merged = null;
      // 두 번 이어서 같은 자리면 멈춘 것으로 보고 합쳐 둔다
      if (still) {
        merged = layer(width, height, dpr, (g) => {
          g.globalCompositeOperation = "lighter";
          paintBackdrop(g);
        });
      }
      mergedAt = key;
    }
    ctx.globalAlpha = 1;

    // 별자리와 링크(SVG)는 같은 만큼 움직여야 누르는 자리가 맞는다
    const dx = -camera.x * 9;
    const dy = -camera.y * 9;
    const at = move(dx, dy);
    if (at !== svgAt) svg.style.transform = ring.style.transform = svgAt = at;
    const px = (i: number) => map.x + stars[i][0] * map.scale + dx;
    const py = (i: number) => map.y + stars[i][1] * map.scale + dy;
    const presence = (id: number) => (id < 0 ? 1 - anyFocus * 0.7 : 1 - anyFocus * 0.7 + focus[id] * 0.7);

    ctx.lineCap = "round";
    for (const [id, path] of paths.entries()) {
      const strength = presence(id);
      ctx.strokeStyle = lineColors[id];
      ctx.lineWidth = 1 + focus[id] * 0.7;
      ctx.globalAlpha = 0.42 * strength + focus[id] * 0.45;
      ctx.beginPath();
      for (let k = 1; k < path.length; k++) {
        const [from, to] = [path[k - 1], path[k]];
        const t = easeOut(clamp((clock - lightAt(to, stars.length) + LINE_MS * 0.5) / LINE_MS));
        if (!t) break;
        ctx.moveTo(px(from), py(from));
        ctx.lineTo(px(from) + (px(to) - px(from)) * t, py(from) + (py(to) - py(from)) * t);
      }
      ctx.stroke();

      // 고른 별자리를 따라 흐르는 빛
      if (focus[id] > 0.05 && path.length > 1) {
        const at = ((clock / 1900) % 1) * (path.length - 1);
        const k = Math.floor(at);
        const [from, to] = [path[k], path[k + 1]];
        ctx.globalAlpha = focus[id];
        ctx.drawImage(sprites[id], px(from) + (px(to) - px(from)) * (at - k) - 9, py(from) + (py(to) - py(from)) * (at - k) - 9, 18, 18);
      }
    }

    for (let i = 0; i < stars.length; i++) {
      const [, , bright, id] = stars[i];
      const since = clock - lightAt(i, stars.length);
      const lit = easeOut(clamp(since / LIGHT_MS));
      const flash = since > 0 ? Math.exp(-since / 260) : 0;
      const twinkle = 0.86 + 0.14 * Math.sin(clock / 1100 + i * 2.4);
      const strength = presence(id) * twinkle;
      const boost = id < 0 ? 0 : focus[id];
      const sprite = id < 0 ? plain : sprites[id];
      const x = px(i);
      const y = py(i);
      const size = (bright ? 44 : 19) * (0.55 + lit * 0.45 + flash * 0.9 + boost * 0.35) * (small ? 0.85 : 1);
      ctx.globalAlpha = clamp((0.16 + lit * 0.84) * strength);
      ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
      if (bright && lit > 0) {
        const ray = (13 + flash * 16 + boost * 5) * lit;
        ctx.drawImage(rayOf(id), x - ray, y - ray, ray * 2, ray * 2);
      }
    }

    if (clock > nextMeteor) {
      meteor = { x: width * (0.45 + Math.random() * 0.5), y: -10, angle: 2.2 + Math.random() * 0.45, born: clock };
      nextMeteor = clock + 6000 + Math.random() * 7000;
    }
    if (meteor) {
      const t = (clock - meteor.born) / 900;
      if (t >= 1) meteor = null;
      else {
        const run = easeOut(t) * Math.min(520, width * 0.6);
        const [cos, sin] = [Math.cos(meteor.angle), Math.sin(meteor.angle)];
        const [x, y] = [meteor.x + cos * run, meteor.y + sin * run];
        const tail = 120 * Math.sin(Math.PI * t);
        const fill = ctx.createLinearGradient(x, y, x - cos * tail, y - sin * tail);
        fill.addColorStop(0, "rgb(255 255 255 / 0.95)");
        fill.addColorStop(1, "rgb(150 200 255 / 0)");
        ctx.globalAlpha = Math.sin(Math.PI * t);
        ctx.strokeStyle = fill;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - cos * tail, y - sin * tail);
        ctx.stroke();
      }
    }
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = now - last;
    // 가만히 있을 때는 초당 30번만 그려 배터리를 아낀다
    if (clock > INTRO_MS + 800 && now > interactive && !meteor && dt < IDLE_FRAME_MS - 2) return;
    last = now;
    clock += Math.min(dt, 64);
    jobs.shift()?.();
    draw(Math.min(dt, 64));
  };
  const update = () => {
    cancelAnimationFrame(raf);
    if (!visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const abort = new AbortController();
  const on = { signal: abort.signal, passive: true };
  const wake = () => { interactive = performance.now() + 1200; };
  banner.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const box = banner.getBoundingClientRect();
    target.x = ((event.clientX - box.left) / box.width - 0.5) * 2;
    target.y = ((event.clientY - box.top) / box.height - 0.5) * 2;
    wake();
  }, on);
  banner.addEventListener("pointerleave", () => { target.x = target.y = 0; wake(); }, on);
  // 배너의 별·시리즈 이름과 왼쪽 카테고리 목록이 모두 data-series를 갖는다
  const pick = (event: Event) => {
    const name = (event.target as Element | null)?.closest?.("[data-series]")?.getAttribute("data-series");
    const next = name ? series.findIndex((s) => s.name === name) : -1;
    if (next !== active) wake();
    active = next;
  };
  document.addEventListener("pointerover", pick, on);
  document.addEventListener("focusin", pick, on);
  document.addEventListener("visibilitychange", update, on);

  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
  const sized = new ResizeObserver(() => { resize(); if (visible) draw(0); });
  resize();
  seen.observe(banner);
  sized.observe(banner);
  update();

  return () => {
    cancelAnimationFrame(raf);
    abort.abort();
    seen.disconnect();
    sized.disconnect();
    ring.remove();
    svg.style.transform = "";
  };
}
