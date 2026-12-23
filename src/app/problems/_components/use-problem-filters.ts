'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { parseProblemFilters, serializeProblemFilters, type IndexedProblem, type ProblemFilters } from '@/lib/problem-index';

const URL_WRITE_DELAY = 250;

/**
 * 화면의 필터는 로컬 상태가 원본이고 주소는 뒤따라 적는다.
 * 키 입력마다 history를 쓰면 Safari가 SecurityError를 던지므로 미뤄서 쓰고, 실패해도 화면은 그대로 둔다.
 */
export function useProblemFilters(problems: IndexedProblem[]) {
  const search = useSearchParams().toString();
  const [seenSearch, setSeenSearch] = useState(search);
  const [filters, setFilters] = useState(() => parseProblemFilters(search, problems));
  // 내비게이션으로 주소가 바뀐 경우. 아래에서 쓰는 주소는 라우터를 거치지 않아 여기에 잡히지 않는다.
  if (search !== seenSearch) {
    setSeenSearch(search);
    setFilters(parseProblemFilters(search, problems));
  }

  const latest = useRef(filters);
  const pending = useRef<{ timer: number; href: string } | null>(null);
  useEffect(() => {
    latest.current = filters;
  }, [filters]);

  const flush = useCallback(() => {
    const job = pending.current;
    pending.current = null;
    if (!job) return;
    window.clearTimeout(job.timer);
    // 그사이 다른 주소로 옮겨 갔다면 새 주소를 덮어쓰지 않는다.
    if (job.href !== window.location.href) return;
    const url = new URL(job.href);
    url.search = serializeProblemFilters(url.search, latest.current);
    try {
      window.history.replaceState(window.history.state, '', url);
    } catch { /* 주소를 못 적어도 필터는 동작한다. */ }
  }, []);

  function update(values: Partial<ProblemFilters>) {
    const next = { ...latest.current, ...values };
    latest.current = next;
    setFilters(next);
    if (pending.current) window.clearTimeout(pending.current.timer);
    const typing = Object.keys(values).join() === 'q';
    pending.current = { href: window.location.href, timer: window.setTimeout(flush, URL_WRITE_DELAY) };
    if (!typing) flush();
  }

  useEffect(() => {
    // 라우터가 아는 주소가 그대로면 useSearchParams가 바뀌지 않아, 직접 주소를 읽는다.
    const apply = (next: string) => {
      latest.current = parseProblemFilters(next, problems);
      setFilters(latest.current);
    };
    const onPopState = () => {
      if (window.location.pathname === '/problems') apply(window.location.search);
    };
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element).closest?.('a');
      if (!anchor) return;
      flush();
      // 같은 페이지로 가는 링크(푸터의 '문제 모아보기')는 필터를 바꾸고 맨 위로 보낸다.
      const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
      if (plain && !anchor.target && anchor.origin === window.location.origin && anchor.pathname === '/problems') {
        apply(anchor.search);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('pagehide', flush);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('click', onClick, true);
      if (pending.current) window.clearTimeout(pending.current.timer);
      pending.current = null;
    };
  }, [problems, flush]);

  return { filters, update };
}
