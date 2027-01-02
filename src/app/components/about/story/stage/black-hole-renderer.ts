/**
 * 블랙홀 그리기. 광선 계산 뒤에는 GPU가 점의 밝기만 바꾼다.
 */
import { POINT_STRIDE, composeHolePoints, thinRays, traceBlackHole, type HoleView } from "@/lib/black-hole";
import { clamp } from "@/lib/easing";
import { createRandom } from "@/lib/random";
import { FRAME_INTERVAL, IDLE_INTERVAL, createLoop } from "./loop";
import type { Scene, SceneContext, SceneInit } from "./protocol";

/** 등장하며 점이 켜지는 시간 */
const FADE = 1400;

/** 같은 간격의 광선 계산은 두 블랙홀이 나눠 쓴다 */
const traced = new Map<number, Float32Array>();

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

export function createBlackHole(
  { reducedMotion, ink: firstInk, step, stars, rayRatio, smoothPointer }: Extract<SceneInit, { kind: "hole" }>,
  { surfaces: [canvas], emit, now }: SceneContext,
): Scene | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false }) as WebGLRenderingContext | null;
  if (!gl) return null;

  let rays = new Float32Array(0);
  let bornAt = 0;
  let failed = false;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let count = 0;
  let view: HoleView = [0, 0, 1];
  let visible = false;
  let ink = firstInk;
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

  const draw = (time: number) => {
    pointer.strength += (pointer.goal - pointer.strength) * 0.08;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(uniforms.ink, ...ink);
    gl.uniform3f(uniforms.view, ...view);
    gl.uniform3f(uniforms.pointer, pointer.x, pointer.y, pointer.strength);
    gl.uniform2f(uniforms.size, width, height);
    gl.uniform1f(uniforms.time, reducedMotion ? 4 : time / 1000 + 4);
    gl.uniform1f(uniforms.dpr, dpr);
    gl.uniform1f(uniforms.show, reducedMotion ? 1 : bornAt ? clamp((now() - bornAt) / FADE) : 0);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  // 점은 움직이지 않고 밝기만 천천히 변해서, 마우스에 반응하거나 등장할 때만 더 자주 그린다
  const interval = () => {
    if (pointer.goal || pointer.strength >= 0.02) return smoothPointer ? 0 : FRAME_INTERVAL;
    return bornAt && now() - bornAt < FADE ? FRAME_INTERVAL : IDLE_INTERVAL;
  };
  const loop = createLoop(
    () => draw(now()),
    interval,
    () => width > 0 && visible && !reducedMotion && !failed && !gl.isContextLost(),
  );

  const upload = () => {
    if (!width || !height || gl.isContextLost()) return;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const points = composeHolePoints(rays, width, height, view, stars, createRandom(11));
    count = points.length / POINT_STRIDE;
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    draw(now());
    loop.schedule();
  };

  // 크기를 받은 뒤에 계산한다. 메인 스레드에서 돌 때도 첫 배치를 막지 않게 한 박자 미룬다.
  // 계산에 실패하면 배경 별만 멈춘 채로 둔다.
  const trace = setTimeout(() => {
    try {
      let all = traced.get(step);
      if (!all) traced.set(step, (all = traceBlackHole(step)));
      rays = new Float32Array(rayRatio < 1 ? thinRays(all, rayRatio) : all);
      bornAt = now();
      emit({ type: "ready" });
    } catch {
      failed = true;
      loop.stop();
      emit({ type: "static" });
    }
    upload();
  });

  const onLost = (event: Event) => {
    event.preventDefault();
    loop.stop();
  };
  const onRestored = () => {
    uniforms = createProgram();
    upload();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return {
    update: (message) => {
      if (message.type === "size") {
        ({ width, height, dpr } = message);
        view = message.view ?? view;
        upload();
      } else if (message.type === "ink") {
        // 테마가 바뀌면 멈춰 있어도 한 번 다시 그린다
        ink = message.ink;
        if (width && !gl.isContextLost()) draw(now());
      } else if (message.type === "pointer") {
        Object.assign(pointer, { x: message.x, y: message.y, goal: message.goal });
        loop.wake();
      } else if (message.type === "visible") {
        visible = message.visible;
        if (visible) loop.schedule();
        else loop.stop();
      }
    },
    stop: () => {
      loop.stop();
      clearTimeout(trace);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
