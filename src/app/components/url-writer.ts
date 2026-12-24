/** 주소를 적는 데 쓰는 window의 일부. */
export type UrlWriterHost = {
  location: { href: string };
  history: { state: unknown; replaceState(data: unknown, unused: string, url: URL): void };
  setTimeout(handler: () => void, delay: number): number;
  clearTimeout(timer: number): void;
};

/**
 * 키 입력마다 history를 쓰면 Safari가 SecurityError를 던지므로 주소는 미뤄서 쓰고, 실패해도 화면은 그대로 둔다.
 */
export function createUrlWriter(host: () => UrlWriterHost, delay: number) {
  let pending: { timer: number; href: string; toSearch: (search: string) => string } | null = null;

  const cancel = () => {
    if (pending) host().clearTimeout(pending.timer);
    pending = null;
  };

  const flush = () => {
    const job = pending;
    cancel();
    // 그사이 다른 주소로 옮겨 갔다면 새 주소를 덮어쓰지 않는다.
    if (!job || job.href !== host().location.href) return;
    const url = new URL(job.href);
    url.search = job.toSearch(url.search);
    try {
      host().history.replaceState(host().history.state, '', url);
    } catch { /* 주소를 못 적어도 필터는 동작한다. */ }
  };

  /** 다시 부르면 앞의 예약은 버린다. */
  const schedule = (toSearch: (search: string) => string) => {
    cancel();
    pending = { toSearch, href: host().location.href, timer: host().setTimeout(flush, delay) };
  };

  return { schedule, flush, cancel };
}
