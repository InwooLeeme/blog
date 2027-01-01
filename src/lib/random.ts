/** 시드가 같으면 같은 순서를 내는 난수(Park–Miller). 별 배치가 방문할 때마다 같게 나온다. */
export function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
