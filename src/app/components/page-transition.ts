/** 첫 진입 경로를 기억해, 다른 경로로 한 번이라도 이동한 뒤에만 등장 애니메이션을 켠다. */
export type TransitionState = { firstPath: string; navigated: boolean };

export function nextTransitionState(state: TransitionState, pathname: string): TransitionState {
  if (state.navigated || pathname === state.firstPath) return state;
  return { ...state, navigated: true };
}
