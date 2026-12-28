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

export function getVisiblePostCount(value: string | null, total: number, pageSize = POST_PAGE_SIZE): number {
  const count = Number(value);
  const valid = Number.isSafeInteger(count) && count >= pageSize && count % pageSize === 0;
  return Math.min(total, valid ? count : pageSize);
}

/** 접힌 시리즈에서 남겨 두는 글 수. */
const SERIES_PREVIEW = 2;

export type SeriesToggle = { id: string; series: string; count: number; expanded: boolean; firstHidden: string };
export type BlogRow = { post: PostItem; toggle?: SeriesToggle };

/**
 * 목록에 그릴 줄. collapse 이면 연달아 나오는 같은 시리즈는 최신 2편만 남긴다(숨길 글이 1편뿐이면 접지 않는다).
 * "더 보기"는 접히지 않은 글만 세므로, 접어도 첫 화면의 글 수가 줄지 않고 펼쳐도 다른 글이 밀려나지 않는다.
 */
export function getBlogRows(results: PostItem[], { collapse, open, shown }: { collapse: boolean; open: readonly string[]; shown: string | null }) {
  const slots: { post: PostItem; hidden: PostItem[] }[] = [];
  for (let start = 0; start < results.length; ) {
    const series = results[start].meta.series;
    let end = start + 1;
    while (series && results[end]?.meta.series === series) end++;
    const run = results.slice(start, end);
    const folds = collapse && run.length > SERIES_PREVIEW + 1;
    (folds ? run.slice(0, SERIES_PREVIEW) : run).forEach((post, index) => {
      slots.push({ post, hidden: folds && index === SERIES_PREVIEW - 1 ? run.slice(SERIES_PREVIEW) : [] });
    });
    start = end;
  }

  const limit = getVisiblePostCount(shown, slots.length);
  const rows: BlogRow[] = [];
  let shownPosts = 0;
  for (const { post, hidden } of slots.slice(0, limit)) {
    shownPosts++;
    if (hidden.length === 0) {
      rows.push({ post });
      continue;
    }
    // 접힌 묶음의 첫 글 slug 를 주소에 적는 식별자로 쓴다.
    const id = rows[rows.length - 1].post.slug;
    const expanded = open.includes(id);
    rows.push({ post, toggle: { id, series: post.meta.series!, count: hidden.length, expanded, firstHidden: hidden[0].slug } });
    if (expanded) {
      rows.push(...hidden.map((item) => ({ post: item })));
      shownPosts += hidden.length;
    }
  }
  return { rows, shownPosts, limit, nextSlug: slots[limit]?.post.slug ?? null };
}
