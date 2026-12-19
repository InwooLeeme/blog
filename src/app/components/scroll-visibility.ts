export function nextHeaderScrolled(
  previous: boolean,
  scrollY: number,
  onPx = 40,
  offPx = 16,
) {
  if (!previous && scrollY > onPx) return true;
  if (previous && scrollY < offPx) return false;
  return previous;
}

/**
 * 떠 있는 버튼(맨 위로, 목차)의 다음 표시 상태.
 * 글을 아래로 읽는 동안에는 숨겨 본문을 가리지 않고, 위로 올리면 다시 보인다.
 * - threshold 이하(페이지 위쪽)에서는 nearTop 값을 그대로 쓴다.
 * - minDelta보다 작은 움직임은 무시해 손떨림 스크롤에 깜빡이지 않게 한다.
 * 반환값의 lastY는 다음 계산의 기준점이다(작은 움직임은 누적해서 본다).
 */
export function nextFloatingVisible(
  state: { visible: boolean; lastY: number },
  scrollY: number,
  { threshold, nearTop, minDelta = 8 }: { threshold: number; nearTop: boolean; minDelta?: number },
): { visible: boolean; lastY: number } {
  if (scrollY <= threshold) return { visible: nearTop, lastY: scrollY };
  const delta = scrollY - state.lastY;
  if (Math.abs(delta) < minDelta) return state;
  return { visible: delta < 0, lastY: scrollY };
}
