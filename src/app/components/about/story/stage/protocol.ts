/**
 * 화면(메인 스레드)과 그리기 사이의 메시지. 같은 메시지를 Worker로 보내거나,
 * Worker를 못 쓸 때는 메인 스레드의 같은 그리기 코드에 그대로 넘긴다.
 */
import type { HoleView } from "@/lib/black-hole";
import type { EndLayout } from "@/lib/watcher";

export type Surface = HTMLCanvasElement | OffscreenCanvas;

export type Colors = { ink: string; paper: string; red: string };

export type SceneInit =
  | { kind: "hole"; reducedMotion: boolean; ink: [number, number, number]; step: number; stars: number; rayRatio: number; smoothPointer: boolean }
  | { kind: "constellation"; reducedMotion: boolean; colors: Colors }
  | { kind: "watcher"; reducedMotion: boolean; colors: Colors; narrow: boolean };

/** 장면의 상태를 바꾸는 메시지. 종류별로 마지막 값만 있으면 장면을 다시 만들 수 있다. */
export type SceneUpdate =
  | { type: "size"; width: number; height: number; dpr: number; view?: HoleView; layout?: EndLayout }
  | { type: "ink"; ink: [number, number, number] }
  | { type: "colors"; colors: Colors }
  | { type: "visible"; visible: boolean }
  | { type: "pointer"; x: number; y: number; goal: number }
  | { type: "goal"; goal: number }
  /** 문구가 바뀌어 캡션을 다시 알려 달라 */
  | { type: "caption" };

export type StageMessage =
  | { type: "init"; id: number; init: SceneInit; surfaces: Surface[]; timeOrigin: number }
  | { type: "destroy"; id: number }
  | (SceneUpdate & { id: number });

export type SceneEvent =
  /** 캔버스 컨텍스트를 만들지 못했다 */
  | { type: "unsupported" }
  | { type: "ready" }
  /** 광선 계산에 실패해 배경 별만 멈춘 채 둔다 */
  | { type: "static" }
  | { type: "caption"; scene: number; opacity: number };

export type StageEvent = SceneEvent & { id: number };

export type Scene = { update: (message: SceneUpdate) => void; stop: () => void };

export type SceneContext = {
  surfaces: Surface[];
  emit: (event: SceneEvent) => void;
  /** 메인 스레드의 performance.now()와 같은 시각 */
  now: () => number;
};
