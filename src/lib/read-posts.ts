/** 끝까지 읽은 글. 이 브라우저에만 저장하고 서버로 보내지 않는다. */
const KEY = "read-posts";
const EMPTY: readonly string[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; slugs: readonly string[] } = { raw: null, slugs: EMPTY };

export function parseReadPosts(raw: string | null): readonly string[] {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((slug): slug is string => typeof slug === "string") : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function getReadPosts(): readonly string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // 저장소를 막아 둔 브라우저에서는 읽은 글이 없는 것으로 본다
  }
  if (raw !== cache.raw) cache = { raw, slugs: parseReadPosts(raw) };
  return cache.slugs;
}

export const getServerReadPosts = () => EMPTY;

export function markPostRead(slug: string) {
  const slugs = getReadPosts();
  if (slugs.includes(slug)) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([...slugs, slug]));
  } catch {
    return;
  }
  for (const notify of listeners) notify();
}

export function subscribeReadPosts(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}
