export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** 0~1 구간의 smoothstep */
export const ease = (x: number) => x * x * (3 - 2 * x);
