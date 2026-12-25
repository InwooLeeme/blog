'use client';

import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import ListToolbar from '../../components/ListToolbar';
import PostRow, { postRowFocus as focus } from '../../components/PostRow';
import type { PostItem } from '@/lib/posts';
import { useT } from '../../components/LocaleProvider';
import { DEFAULT_KIND, filterPosts, getKindTags, getVisiblePostCount, parseBlogFilters, POST_PAGE_SIZE, type BlogFilters, type KindFilter } from './filter-posts';
import { useBlogLocation } from './use-blog-location';

type BlogViewProps = BlogFilters & { posts: PostItem[]; update: (values: Partial<BlogFilters>) => void };

/** 정적 HTML에는 기본 목록(fallback)이 실리고, 클라이언트에서는 첫 렌더부터 주소의 필터를 적용한다. */
export default function BlogExplorer({ posts }: { posts: PostItem[] }) {
  return (
    <Suspense fallback={<BlogView posts={posts} {...parseBlogFilters('')} update={() => {}} />}>
      <FilteredBlog posts={posts} />
    </Suspense>
  );
}

function FilteredBlog({ posts }: { posts: PostItem[] }) {
  return <BlogView posts={posts} {...useBlogLocation()} />;
}

function BlogView({ posts, q: query, tag, kind, shown, update }: BlogViewProps) {
  const t = useT();
  const sortedTags = useMemo(() => getKindTags(posts, kind), [posts, kind]);
  const results = useMemo(() => filterPosts(posts, query, tag, kind), [posts,query,tag,kind]);
  const visibleCount = getVisiblePostCount(shown, results.length);
  const list = useRef<HTMLOListElement>(null);
  const resultStatus = useRef<HTMLParagraphElement>(null);
  const pendingFocus = useRef<number | 'results' | null>(null);
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target === null) return;
    const element = target === 'results' ? resultStatus.current : list.current?.children[target]?.querySelector<HTMLAnchorElement>('h2 a');
    element?.focus({preventScroll: true});
    element?.scrollIntoView({block: 'start', behavior: 'instant'});
  });
  const showMore = () => {
    pendingFocus.current = visibleCount;
    update({shown: String(visibleCount + POST_PAGE_SIZE)});
  };
  const selectPostTag = (value: string) => {
    pendingFocus.current = 'results';
    update({tag: value});
    // Selecting the already-active tag still brings the result summary into view.
    if (tag === value && !shown) {
      pendingFocus.current = null;
      resultStatus.current?.focus({preventScroll: true});
      resultStatus.current?.scrollIntoView({block: 'start', behavior: 'instant'});
    }
  };
  const active = Boolean(query || tag || kind !== DEFAULT_KIND);
  const reset = () => update({q: '', tag: null, kind: DEFAULT_KIND});
  // 지금 종류에서 결과가 없으면, 전체 글에서는 몇 개가 나오는지 알려 준다.
  const allKindCount = useMemo(() => results.length === 0 && kind !== 'all' ? filterPosts(posts, query, tag, 'all').length : 0, [posts, query, tag, kind, results.length]);
  const changeKind = (next: KindFilter) => {
    const available = getKindTags(posts, next);
    update({kind: next, tag: available.some(item => item.tag === tag) ? tag : null});
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 border-b pb-2 sm:pb-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('blog.pageTitle')}</h1>
        <nav aria-label={t('blog.explore')} className="flex gap-6 text-sm">
          <Link href="/blog/series" className={`inline-flex min-h-11 items-center underline-offset-4 hover:underline ${focus}`}>{t('series.title')}</Link>
          <Link href="/problems" className={`inline-flex min-h-11 items-center underline-offset-4 hover:underline ${focus}`}>{t('problems.title')}</Link>
        </nav>
      </header>
      <section aria-label={t('blog.pageTitle')}>
        <ListToolbar
          resultsId="blog-results"
          search={{id: 'blog-search', label: t('blog.searchLabel'), placeholder: t('blog.searchPlaceholder'), value: query, onChange: value => update({q: value})}}
          tabs={{
            label: t('blog.kind'),
            selected: kind,
            onSelect: value => changeKind(value as KindFilter),
            options: (['article','solve-log','all'] as const).map(value => ({value, label: t(value === 'all' ? 'sidebar.all' : value === 'article' ? 'blog.articles' : 'blog.solveLogs'), count: filterPosts(posts, '', null, value).length})),
          }}
          tags={{label: t('blog.tags'), selected: tag, onSelect: value => update({tag: value}), options: sortedTags.map(item => ({value: item.tag, label: item.tag, count: item.count}))}}
          status={<p ref={resultStatus} tabIndex={-1} className="scroll-mt-14 focus-visible:outline-2 focus-visible:outline-ring" role="status" aria-live="polite" aria-atomic="true">{t('blog.resultCount',{n:results.length})}{tag ? ` · ${tag}` : ''} · {t('blog.latestFirst')}</p>}
          onReset={active ? reset : undefined}
        />
        <ol ref={list} id="blog-results" className="divide-y border-b">
          {results.slice(0, visibleCount).map(({slug,meta}) => <li key={slug}>
            <PostRow slug={slug} meta={meta} renderTag={item => <button type="button" key={item} onClick={() => selectPostTag(item)} aria-label={t('blog.filterTag', {tag: item})} aria-controls="blog-results" className={`min-h-11 rounded-sm px-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline ${focus}`}>{item}</button>} />
          </li>)}
        </ol>
        {results.length > 0 && <div className="flex flex-col items-center gap-2 py-6">
          <p role="status" aria-live="polite" aria-atomic="true" className="text-sm text-muted-foreground">{t('blog.visibleCount', {shown: visibleCount, total: results.length})}</p>
          {visibleCount < results.length && <button type="button" onClick={showMore} aria-controls="blog-results" className={`min-h-11 rounded-sm px-5 text-sm underline underline-offset-4 ${focus}`}>{t('blog.showMore')}</button>}
        </div>}
        {results.length === 0 && <div className="py-16 text-center"><p className="font-medium">{t('blog.noResults')}</p><p className="mt-2 text-sm text-muted-foreground">{t('blog.tryAgain')}</p>
          {allKindCount > 0 && <button type="button" onClick={() => changeKind('all')} className={`mt-4 min-h-11 rounded-sm px-3 text-sm underline underline-offset-4 ${focus}`}>{t('blog.searchAllKinds', {n: allKindCount})}</button>}
        </div>}
      </section>
    </div>
  );
}
