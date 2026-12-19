"use client";

import { useEffect, useState } from "react";
import { subscribeToScroll } from "./scroll-subscriber";
import { nextFloatingVisible } from "./scroll-visibility";

/** 떠 있는 버튼이 지금 보여야 하는지 — 규칙은 nextFloatingVisible 참고 */
export function useFloatingVisible(threshold: number, nearTop: boolean): boolean {
  const [visible, setVisible] = useState(nearTop);

  useEffect(() => {
    let state = { visible: nearTop, lastY: window.scrollY };
    const onScroll = () => {
      state = nextFloatingVisible(state, window.scrollY, { threshold, nearTop });
      setVisible(state.visible);
    };
    onScroll();
    return subscribeToScroll(onScroll);
  }, [threshold, nearTop]);

  return visible;
}
