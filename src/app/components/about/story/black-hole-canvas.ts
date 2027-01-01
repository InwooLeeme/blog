/**
 * 블랙홀 캔버스. 광선 계산은 Worker가 한 번만 하고, 이후에는 GPU가 점의 밝기만 바꾼다.
 */
import { POINT_STRIDE, composeHolePoints, cssRgbToUnit, placeBlackHole, type HoleView } from "@/lib/black-hole";
import { clamp } from "@/lib/easing";
import { createRandom } from "@/lib/random";

const BACKGROUND_STARS = 260;
const FRAME_INTERVAL = 30;

const VERTEX_SHADER = `attribute vec4 a;attribute vec2 b;uniform vec3 v,m;uniform vec2 size;uniform float t,dpr,show;varying float al;
float h(float n){return fract(sin(n*127.1)*43758.5);}
float n1(float x,float s){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(mod(i,40.)+s*57.),h(mod(i+1.,40.)+s*57.),f);}
void main(){
  float star=step(a.z,0.),ring=floor(a.z*3.2),br;
  vec2 p;
  if(star>.5){p=a.xy;br=b.x*(.65+.35*sin(t*(.5+b.y)+b.y*40.));}
  else{
    float s=n1((a.w/6.28318+.5)*40.+40.*fract(t*.29/pow(a.z,1.5)),ring);
    p=a.xy*v.z+v.xy;br=b.x*(.3+1.15*s*s);
  }
  vec2 d=p-m.xy;float l=length(d)+1.;
  p+=d/l*m.z*1500./(l+30.)*(.35+b.y);
  gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0.,1.);
  al=clamp(br*1.5,0.,1.)*step(b.y*.28*(1.-star),br)*mix(smoothstep(b.y*.7,b.y*.7+.3,show),1.,star);
  gl_PointSize=dpr*mix(.9+1.5*clamp(br,0.,1.1),1.2+b.y*1.6,star);
}`;
const FRAGMENT_SHADER = `precision mediump float;uniform vec3 ink;varying float al;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(ink,1.)*al*smoothstep(.5,.3,d);}`;

/** host 안에 캔버스를 만들어 그린다. 점의 색은 host의 글자색을 따른다. */
export function startBlackHole(host: HTMLElement, reducedMotion: boolean) {
  // 캔버스를 여기서 만들고 정리할 때 없앤다. 컨텍스트를 버린 캔버스는 다시 쓸 수 없다.
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return { recolor: () => {}, stop: () => {} };
  host.append(canvas);

  let rays = new Float32Array(0);
  let bornAt = 0;
  let failed = false;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let count = 0;
  let view: HoleView = [0, 0, 1];
  let visible = true;
  let frame = 0;
  let lastDraw = 0;
  const readInk = () => cssRgbToUnit(getComputedStyle(host).color);
  let ink = readInk();
  const pointer = { x: -999, y: -999, strength: 0, goal: 0 };

  const createProgram = () => {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX_SHADER],
      [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const stride = POINT_STRIDE * Float32Array.BYTES_PER_ELEMENT;
    const a = gl.getAttribLocation(program, "a");
    const b = gl.getAttribLocation(program, "b");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 4, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(b);
    gl.vertexAttribPointer(b, 2, gl.FLOAT, false, stride, 4 * Float32Array.BYTES_PER_ELEMENT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    return {
      view: uniform("v"),
      pointer: uniform("m"),
      size: uniform("size"),
      time: uniform("t"),
      dpr: uniform("dpr"),
      show: uniform("show"),
      ink: uniform("ink"),
    };
  };
  let uniforms = createProgram();

  const animating = () => visible && !reducedMotion && !failed && !document.hidden && !gl.isContextLost();

  const stopLoop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const schedule = () => {
    if (!frame && width && animating()) frame = requestAnimationFrame(tick);
  };

  const draw = (now: number) => {
    lastDraw = now;
    pointer.strength += (pointer.goal - pointer.strength) * 0.08;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(uniforms.ink, ...ink);
    gl.uniform3f(uniforms.view, ...view);
    gl.uniform3f(uniforms.pointer, pointer.x, pointer.y, pointer.strength);
    gl.uniform2f(uniforms.size, width, height);
    gl.uniform1f(uniforms.time, reducedMotion ? 4 : now / 1000 + 4);
    gl.uniform1f(uniforms.dpr, dpr);
    gl.uniform1f(uniforms.show, reducedMotion ? 1 : bornAt ? clamp((performance.now() - bornAt) / 1400) : 0);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  function tick(now: number) {
    frame = 0;
    // 느린 회전은 초당 30장이면 충분하다. 마우스에 반응할 때만 60장으로 그린다.
    const idle = pointer.strength < 0.02 && !pointer.goal;
    if (!idle || now - lastDraw >= FRAME_INTERVAL) draw(now);
    schedule();
  }

  const upload = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height || gl.isContextLost()) return;
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    view = placeBlackHole(width, height);
    const points = composeHolePoints(rays, width, height, view, BACKGROUND_STARS, createRandom(11));
    count = points.length / POINT_STRIDE;
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    draw(performance.now());
    schedule();
  };

  // 계산에 실패하면 메인 스레드에서 대신 하지 않고, 배경 별만 멈춘 채로 둔다.
  let worker: Worker | null = null;
  const fail = () => {
    failed = true;
    stopLoop();
    worker?.terminate();
    host.dataset.state = "static";
  };
  try {
    worker = new Worker(new URL("./black-hole.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<Float32Array<ArrayBuffer>>) => {
      rays = event.data;
      bornAt = performance.now();
      worker?.terminate();
      host.dataset.state = "ready";
      upload();
    };
    worker.onerror = fail;
    worker.postMessage(window.innerWidth < 700 ? 0.1 : 0.078);
  } catch {
    fail();
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  const hero = host.parentElement;
  if (hero && !reducedMotion) {
    hero.addEventListener(
      "pointermove",
      (event) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;
        pointer.goal = 1;
      },
      { signal },
    );
    hero.addEventListener("pointerleave", () => (pointer.goal = 0), { signal });
  }
  document.addEventListener("visibilitychange", () => (document.hidden ? stopLoop() : schedule()), { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      stopLoop();
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      uniforms = createProgram();
      upload();
    },
    { signal },
  );

  const resize = new ResizeObserver(upload);
  resize.observe(host);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else stopLoop();
  });
  intersection.observe(host);

  /** 테마가 바뀌면 멈춰 있어도 한 번 다시 그린다 */
  const recolor = () => {
    ink = readInk();
    if (width && !gl.isContextLost()) draw(performance.now());
  };

  const stop = () => {
    stopLoop();
    worker?.terminate();
    listeners.abort();
    resize.disconnect();
    intersection.disconnect();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
    delete host.dataset.state;
  };
  return { recolor, stop };
}
