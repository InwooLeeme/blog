'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import { parseProblemFilters, serializeProblemFilters, type IndexedProblem, type ProblemFilters } from '@/lib/problem-index';

const problemLocationEvent = 'problem-location-change';
function subscribe(notify: () => void) {
  window.addEventListener('popstate', notify);
  window.addEventListener(problemLocationEvent, notify);
  return () => {
    window.removeEventListener('popstate', notify);
    window.removeEventListener(problemLocationEvent, notify);
  };
}
const snapshot = () => window.location.search;
const serverSnapshot = () => '';

/**
 * 같은 페이지로 가는 Link(푸터의 '문제 모아보기' 등)는 popstate 없이 주소만 바꾼다.
 * useSearchParams는 Suspense 경계가 필요해, 목록이 정적 HTML에 남도록 훅과 분리한다.
 */
export function ProblemLocationSync() {
  const params = useSearchParams();
  useEffect(() => {
    window.dispatchEvent(new Event(problemLocationEvent));
  }, [params]);
  return null;
}

export function useProblemLocation(problems: IndexedProblem[]) {
  const search = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const filters = parseProblemFilters(search, problems);

  function update(values: Partial<ProblemFilters>) {
    const url = new URL(window.location.href);
    url.search = serializeProblemFilters(url.search, { ...parseProblemFilters(url.search, problems), ...values });
    // Replace while typing/filtering so Back returns to the previous page, not every keystroke.
    window.history.replaceState(window.history.state, '', url);
    window.dispatchEvent(new Event(problemLocationEvent));
  }

  return { filters, update };
}
