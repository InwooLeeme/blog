'use client';

import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { useT } from '../../components/LocaleProvider';
import ListToolbar from '../../components/ListToolbar';
import { postRowFocus as focus } from '../../components/PostRow';
import { filterProblems, formatProblemTag, getProblemFacets, MAX_QUERY_LENGTH, PROBLEM_PAGE_SIZE, type IndexedProblem } from '@/lib/problem-index';
import { getVisiblePostCount } from '../../blog/_components/filter-posts';
import { useProblemFilters, type ProblemLocation } from './use-problem-filters';

const NO_FILTERS: ProblemLocation = { platform: null, tag: null, q: '', shown: null };

/** 정적 HTML에는 전체 목록(fallback)이 실리고, 클라이언트에서는 첫 렌더부터 주소의 필터를 적용한다. */
export default function ProblemExplorer({ problems }: { problems: IndexedProblem[] }) {
  return (
    <Suspense fallback={<ProblemView problems={problems} filters={NO_FILTERS} update={() => {}} />}>
      <FilteredProblems problems={problems} />
    </Suspense>
  );
}

function FilteredProblems({ problems }: { problems: IndexedProblem[] }) {
  const { filters, update } = useProblemFilters(problems);
  // page.tsx의 인라인 스크립트가 직접 접속 때 가려 둔 목록을 드러낸다.
  useLayoutEffect(() => document.documentElement.removeAttribute('data-problem-filtering'), []);
  return <ProblemView problems={problems} filters={filters} update={update} />;
}

function ProblemView({ problems, filters, update }: { problems: IndexedProblem[]; filters: ProblemLocation; update: (values: Partial<ProblemLocation>) => void }) {
  const t = useT();
  const { platform, tag, q, shown } = filters;
  const results = useMemo(() => filterProblems(problems, { platform, tag, q }), [problems, platform, tag, q]);
  const facets = useMemo(() => getProblemFacets(problems, { platform, tag, q }), [problems, platform, tag, q]);
  const resultStatus = useRef<HTMLParagraphElement>(null);
  const visibleCount = getVisiblePostCount(shown, results.length, PROBLEM_PAGE_SIZE);
  const list = useRef<HTMLOListElement>(null);
  const pendingFocus = useRef<number | null>(null);
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target === null) return;
    const element = list.current?.children[target]?.querySelector<HTMLAnchorElement>('h2 a');
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  const showMore = () => {
    pendingFocus.current = visibleCount;
    update({ shown: String(visibleCount + PROBLEM_PAGE_SIZE) });
  };
  const active = Boolean(platform || tag || q);
  const reset = () => {
    update({ platform: null, tag: null, q: '' });
    resultStatus.current?.focus({ preventScroll: true });
  };

  return (
    <div data-problem-explorer className="mx-auto w-full max-w-4xl px-5 pb-16 pt-6 sm:px-8 sm:pt-10">
      <header className="border-b pb-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('problems.title')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('problems.description')}</p>
      </header>
      <section aria-label={t('problems.title')}>
        <ListToolbar
          resultsId="problem-results"
          search={{ id: 'problem-search', label: t('problems.searchLabel'), placeholder: t('problems.searchPlaceholder'), value: q, maxLength: MAX_QUERY_LENGTH, onChange: value => update({ q: value }) }}
          tabs={{
            label: t('problems.platform'),
            selected: platform,
            onSelect: value => update({ platform: value }),
            options: [{ value: null, label: t('sidebar.all'), count: facets.allPlatforms }, ...facets.platforms.map(item => ({ value: item.value, label: item.value, count: item.count }))],
          }}
          tags={{ label: t('problems.tags'), selected: tag, onSelect: value => update({ tag: value }), options: facets.tags.map(item => ({ value: item.value, label: formatProblemTag(item.value), count: item.count })) }}
          status={<p ref={resultStatus} tabIndex={-1} className="focus-visible:outline-2 focus-visible:outline-ring" role="status" aria-live="polite" aria-atomic="true">{t(results.length === 1 ? 'problems.resultCountOne' : 'problems.resultCount', { n: results.length })}{tag ? ` · ${formatProblemTag(tag)}` : ''} · {t('blog.latestFirst')}</p>}
          onReset={active ? reset : undefined}
        />
        <ol ref={list} id="problem-results" className="divide-y border-b empty:hidden">
          {results.slice(0, visibleCount).map(problem => (
            <li key={`${problem.slug}#${problem.anchor}|${problem.link}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 py-3 sm:grid-cols-[6rem_minmax(0,1fr)_auto]">
              <span className="col-span-2 text-xs font-medium text-muted-foreground sm:col-span-1 sm:flex sm:min-h-11 sm:items-center">{problem.platform}</span>
              <div className="min-w-0">
                <h2 className="text-base font-medium leading-snug tracking-normal wrap-anywhere">
                  <Link href={`/blog/${problem.slug}${problem.anchor ? `#${problem.anchor}` : ''}`} prefetch={false} className={`block w-fit scroll-mt-14 rounded-sm py-[0.6875rem] underline-offset-4 hover:underline ${focus}`}>{problem.title}</Link>
                </h2>
                {problem.tags.length > 0 && <ul aria-label={t('problems.tags')} className="flex flex-wrap gap-x-3 text-sm text-foreground/80">
                  {problem.tags.map(item => <li key={item}>{formatProblemTag(item)}</li>)}
                </ul>}
                <Link href={`/blog/${problem.slug}`} prefetch={false} className={`mt-1 inline-flex min-h-6 items-center rounded-sm text-sm text-muted-foreground underline-offset-4 wrap-anywhere hover:text-foreground hover:underline ${focus}`}>{problem.postTitle}</Link>
              </div>
              {problem.link && <a href={problem.link} target="_blank" rel="noreferrer" aria-label={t('problems.originalLabel', { title: problem.title })} className={`inline-flex min-h-11 min-w-11 items-center justify-end gap-1 rounded-sm text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline ${focus}`}>
                {t('problems.original')} <ExternalLink aria-hidden className="size-3.5" />
              </a>}
            </li>
          ))}
        </ol>
        {results.length > 0 && <div className="flex flex-col items-center gap-2 py-6">
          <p role="status" aria-live="polite" aria-atomic="true" className="text-sm text-muted-foreground">{t('problems.visibleCount', { shown: visibleCount, total: results.length })}</p>
          {visibleCount < results.length && <button type="button" onClick={showMore} aria-controls="problem-results" className={`min-h-11 rounded-sm px-5 text-sm underline underline-offset-4 ${focus}`}>{t('problems.showMore')}</button>}
        </div>}
        {results.length === 0 && <div className="py-16 text-center">
          <p className="font-medium">{t('problems.noResults')}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t('blog.tryAgain')}</p>
          <button type="button" onClick={reset} className={`mt-4 min-h-11 rounded-sm px-3 text-sm underline underline-offset-4 ${focus}`}>{t('blog.reset')}</button>
        </div>}
      </section>
    </div>
  );
}
