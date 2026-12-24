'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { createUrlWriter } from './url-writer';

const URL_WRITE_DELAY = 250;

type Options<T> = {
  pathname: string;
  parse: (search: string) => T;
  /** 지금 주소의 쿼리에 필터를 반영한 쿼리를 돌려준다. */
  serialize: (search: string, filters: T) => string;
  /** 클릭·pagehide 직전, 밀린 주소를 적은 뒤에 부른다. */
  onLeave?: () => void;
};

/**
 * 화면의 필터는 로컬 상태가 원본이고 주소는 뒤따라 적는다. 주소는 replace라서 Back은 이전 페이지로 간다.
 * parse·serialize·onLeave는 렌더마다 바뀌지 않아야 한다.
 */
export function useUrlFilters<T extends { q: string }>({ pathname, parse, serialize, onLeave }: Options<T>) {
  const search = useSearchParams().toString();
  const [seenSearch, setSeenSearch] = useState(search);
  const [filters, setFilters] = useState(() => parse(search));
  // 내비게이션으로 주소가 바뀐 경우. 아래에서 쓰는 주소는 라우터를 거치지 않아 여기에 잡히지 않는다.
  if (search !== seenSearch) {
    setSeenSearch(search);
    setFilters(parse(search));
  }

  const latest = useRef(filters);
  const [writer] = useState(() => createUrlWriter(() => window, URL_WRITE_DELAY));
  useEffect(() => {
    latest.current = filters;
  }, [filters]);

  /** typing이면 주소 쓰기를 미루고, 아니면 바로 적는다. */
  function update(values: Partial<T>, typing = Object.keys(values).join() === 'q') {
    const next = { ...latest.current, ...values };
    latest.current = next;
    setFilters(next);
    writer.schedule((current) => serialize(current, latest.current));
    if (!typing) writer.flush();
  }

  useEffect(() => {
    // 라우터가 아는 주소가 그대로면 useSearchParams가 바뀌지 않아, 직접 주소를 읽는다.
    const apply = (next: string) => {
      latest.current = parse(next);
      setFilters(latest.current);
    };
    const onPopState = () => {
      if (window.location.pathname === pathname) apply(window.location.search);
    };
    const onPageHide = () => {
      writer.flush();
      onLeave?.();
    };
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element).closest?.('a');
      if (anchor) writer.flush();
      onLeave?.();
      if (!anchor) return;
      // 같은 페이지로 가는 링크(헤더·푸터)는 필터를 바꾸고 맨 위로 보낸다.
      const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
      if (plain && !anchor.target && anchor.origin === window.location.origin && anchor.pathname === pathname) {
        apply(anchor.search);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('click', onClick, true);
      writer.cancel();
    };
  }, [pathname, parse, onLeave, writer]);

  return { filters, update };
}
