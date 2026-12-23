import type { PostItem, PostKind } from '@/lib/posts';

export type KindFilter = PostKind | 'all';

/** 블로그 목록은 아티클을 먼저 보여 준다. 풀이 로그와 전체는 ?kind= 로 고른다. */
export const DEFAULT_KIND: KindFilter = 'article';

export function parseKind(raw: string | null): KindFilter {
  return raw === 'all' || raw === 'article' || raw === 'solve-log' ? raw : DEFAULT_KIND;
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
