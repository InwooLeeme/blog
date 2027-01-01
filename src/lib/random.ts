/** 시드가 같으면 같은 순서를 내는 난수(Park–Miller). 별 배치가 방문할 때마다 같게 나온다. */
export function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** 두 값으로 정해지는 흔들림 (-0.5 ~ 0.5). 손으로 찍은 듯한 선과 점에 쓴다. */
export const wobble = (a: number, b: number) => {
  const value = Math.sin(a * 91.7 + b * 37.3) * 43758.5;
  return value - Math.floor(value) - 0.5;
};
