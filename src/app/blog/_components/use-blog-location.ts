'use client';

import { useEffect, useRef } from 'react';
import { useUrlFilters } from '../../components/use-url-filters';
import { parseBlogFilters, serializeBlogFilters, type BlogFilters } from './filter-posts';

// 이동 직전에 저장한다. 스크롤 프레임마다 쓰지 않는다.
function saveScroll() {
  if (window.location.pathname !== '/blog') return;
  try { sessionStorage.setItem(`blog-scroll:${window.location.search}`, String(window.scrollY)); } catch {}
}

export function useBlogLocation() {
  const { filters, update } = useUrlFilters({ pathname: '/blog', parse: parseBlogFilters, serialize: serializeBlogFilters, onLeave: saveScroll });

  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    let frame = 0;
    try {
      const saved = sessionStorage.getItem(`blog-scroll:${window.location.search}`);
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
  }, []);

  return {
    ...filters,
    // 검색 조건이 바뀌면 더 보기 상태는 처음으로 돌아간다.
    update: (values: Partial<BlogFilters>) => update(
      'q' in values || 'tag' in values || 'kind' in values ? { shown: null, ...values } : values,
      Object.keys(values).join() === 'q',
    ),
  };
}
