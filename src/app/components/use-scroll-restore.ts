'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * 목록에서 글로 갔다가 돌아오면 보던 위치를 되돌린다. 주소의 필터마다 따로 기억한다.
 * 돌려주는 함수는 이동 직전에 부른다. 스크롤 프레임마다 쓰지 않는다.
 */
export function useScrollRestore(pathname: string, key: string) {
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    let frame = 0;
    try {
      const saved = sessionStorage.getItem(`${key}:${window.location.search}`);
      if (saved !== null) {
        const y = Number(saved);
        if (Number.isFinite(y) && y >= 0) frame = requestAnimationFrame(() => {
          restored.current = true;
          window.scrollTo({top: y, behavior: 'instant'});
        });
      }
    } catch { /* Browsing still works when storage is unavailable. */ }
    if (!frame) restored.current = true;
    return () => cancelAnimationFrame(frame);
  }, [key]);

  return useCallback(() => {
    if (window.location.pathname !== pathname) return;
    try { sessionStorage.setItem(`${key}:${window.location.search}`, String(window.scrollY)); } catch {}
  }, [pathname, key]);
}
