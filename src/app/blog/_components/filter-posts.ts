import type { PostItem, PostKind } from '@/lib/posts';

export type KindFilter = PostKind | 'all';

/** 블로그 목록은 아티클을 먼저 보여 준다. 풀이 로그와 전체는 ?kind= 로 고른다. */
export const DEFAULT_KIND: KindFilter = 'article';

export function parseKind(raw: string | null): KindFilter {
  return raw === 'all' || raw === 'article' || raw === 'solve-log' ? raw : DEFAULT_KIND;
}

export type BlogFilters = { q: string; tag: string | null; kind: KindFilter; shown: string | null };

export function parseBlogFilters(search: string): BlogFilters {
  const params = new URLSearchParams(search);
  return { q: params.get('q') ?? '', tag: params.get('tag') || null, kind: parseKind(params.get('kind')), shown: params.get('shown') };
}

/** 필터가 아닌 파라미터는 남기고, 기본값은 주소에 적지 않는다. */
export function serializeBlogFilters(search: string, filters: BlogFilters): string {
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries(filters)) {
    if (!value || (key === 'kind' && value === DEFAULT_KIND)) params.delete(key);
    else params.set(key, value);
  }
  return params.toString();
}

export function filterPosts(posts: PostItem[], query: string, tag: string | null, kind: KindFilter) {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return posts.filter(({ meta }) => {
    const text = [meta.title, ...(meta.tags ?? [])].join(' ').toLocaleLowerCase();
    return (!tag || meta.tags?.includes(tag)) &&
      (kind === 'all' || (meta.kind ?? 'article') === kind) &&
      terms.every(term => text.includes(term));
  }).sort((a, b) => b.meta.date.localeCompare(a.meta.date) || a.slug.localeCompare(b.slug));
}

/** Only omit summaries that repeat the complete title (optionally followed by 풀이). */
export function getListSummary(title: string, summary?: string): string | null {
  if (!summary?.trim()) return null;
  const normalize = (text: string) => text.normalize('NFKC').toLocaleLowerCase().replace(/[\p{P}\p{Z}\s]/gu, '');
  const heading = normalize(title);
  const description = normalize(summary);
  return description === heading || description === `${heading}풀이` ? null : summary;
}

export function getKindTags(posts: PostItem[], kind: KindFilter) {
  const counts = new Map<string, number>();
  for (const { meta } of posts) {
    if (kind !== 'all' && (meta.kind ?? 'article') !== kind) continue;
    for (const tag of new Set(meta.tags ?? [])) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts].map(([tag, count]) => ({tag, count})).sort((a,b) => b.count-a.count || a.tag.localeCompare(b.tag, 'ko'));
}

export const POST_PAGE_SIZE = 15;

export function getVisiblePostCount(value: string | null, total: number): number {
  const count = Number(value);
  const valid = Number.isSafeInteger(count) && count >= POST_PAGE_SIZE && count % POST_PAGE_SIZE === 0;
  return Math.min(total, valid ? count : POST_PAGE_SIZE);
}
