'use client';

import { Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { useT } from '../../components/LocaleProvider';
import { postRowFocus as focus } from '../../components/PostRow';
import { filterProblems, formatProblemTag, getProblemFacets, getVisibleTags, MAX_QUERY_LENGTH, PRIMARY_TAG_COUNT, type IndexedProblem, type ProblemFilters } from '@/lib/problem-index';
import { useProblemFilters } from './use-problem-filters';

const NO_FILTERS: ProblemFilters = { platform: null, tag: null, q: '' };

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

function ProblemView({ problems, filters, update }: { problems: IndexedProblem[]; filters: ProblemFilters; update: (values: Partial<ProblemFilters>) => void }) {
  const t = useT();
  const { platform, tag, q } = filters;
  const [expanded, setExpanded] = useState(false);
  const results = useMemo(() => filterProblems(problems, { platform, tag, q }), [problems, platform, tag, q]);
  const facets = useMemo(() => getProblemFacets(problems, { platform, tag, q }), [problems, platform, tag, q]);
  const visibleTags = getVisibleTags(facets.tags, tag, expanded);
  const resultStatus = useRef<HTMLParagraphElement>(null);
  const active = Boolean(platform || tag || q);
  const reset = () => {
    update({ platform: null, tag: null, q: '' });
    resultStatus.current?.focus({ preventScroll: true });
  };
  const buttonClass = (selected: boolean) => `min-h-11 rounded-sm px-3 text-sm ${focus} ${selected ? 'bg-muted font-semibold text-foreground underline decoration-accent-brand decoration-2 underline-offset-8' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`;
  const count = (n: number) => <span className="tabular-nums text-muted-foreground">{n}</span>;

  return (
    <div data-problem-explorer className="mx-auto w-full max-w-4xl px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <header className="border-b pb-6">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('problems.title')} <span className="ml-2 text-lg font-normal tabular-nums text-muted-foreground">{problems.length}</span></h1>
        <p className="mt-3 text-sm text-muted-foreground">{t('problems.description')}</p>
      </header>
      <section aria-label={t('problems.filters')} className="space-y-5 py-6">
        <div>
          <label htmlFor="problem-search" className="mb-2 block text-sm font-medium">{t('problems.searchLabel')}</label>
          <input id="problem-search" type="search" value={q} maxLength={MAX_QUERY_LENGTH} onChange={e => update({ q: e.target.value })} placeholder={t('problems.searchPlaceholder')} aria-controls="problem-results" className={`min-h-12 w-full rounded-sm border border-border bg-background px-4 text-base placeholder:text-muted-foreground ${focus}`} />
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">{t('problems.platform')}</legend>
          <div className="flex flex-wrap gap-1">
            <button type="button" aria-pressed={!platform} onClick={() => update({ platform: null })} className={buttonClass(!platform)}>{t('sidebar.all')}&ensp;{count(facets.allPlatforms)}</button>
            {facets.platforms.map(item => <button type="button" key={item.value} aria-pressed={platform === item.value} onClick={() => update({ platform: platform === item.value ? null : item.value })} className={buttonClass(platform === item.value)}>{item.value}&ensp;{count(item.count)}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">{t('problems.tags')}</legend>
          <div id="problem-tags" className="flex flex-wrap gap-1">
            <button type="button" aria-pressed={!tag} onClick={() => update({ tag: null })} className={buttonClass(!tag)}>{t('sidebar.all')}&ensp;{count(facets.allTags)}</button>
            {visibleTags.map(item => <button type="button" key={item.value} aria-pressed={tag === item.value} onClick={() => update({ tag: tag === item.value ? null : item.value })} className={buttonClass(tag === item.value)}>{formatProblemTag(item.value)}&ensp;{count(item.count)}</button>)}
            {facets.tags.length > PRIMARY_TAG_COUNT && <button type="button" aria-expanded={expanded} aria-controls="problem-tags" onClick={() => setExpanded(!expanded)} className={`min-h-11 rounded-sm px-3 text-sm underline underline-offset-4 ${focus}`}>{t(expanded ? 'blog.tagsLess' : 'blog.tagsAll')}</button>}
          </div>
        </fieldset>
      </section>
      <section aria-label={t('problems.title')}>
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 border-b pb-2 text-sm text-muted-foreground">
          <p ref={resultStatus} tabIndex={-1} className="focus-visible:outline-2 focus-visible:outline-ring" role="status" aria-live="polite" aria-atomic="true">{t(results.length === 1 ? 'problems.resultCountOne' : 'problems.resultCount', { n: results.length })} · {t('blog.latestFirst')}</p>
          {active && <button type="button" onClick={reset} className={`min-h-11 rounded-sm text-foreground underline underline-offset-4 ${focus}`}>{t('blog.reset')}</button>}
        </div>
        <ol id="problem-results" className="divide-y border-b empty:hidden">
          {results.map(problem => (
            <li key={`${problem.slug}#${problem.anchor}|${problem.link}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 py-3 sm:grid-cols-[6rem_minmax(0,1fr)_auto]">
              <span className="col-span-2 text-xs font-medium text-muted-foreground sm:col-span-1 sm:flex sm:min-h-11 sm:items-center">{problem.platform}</span>
              <div className="min-w-0">
                <h2 className="text-base font-medium leading-snug tracking-normal wrap-anywhere">
                  <Link href={`/blog/${problem.slug}#${problem.anchor}`} prefetch={false} className={`block w-fit rounded-sm py-[0.6875rem] underline-offset-4 hover:underline ${focus}`}>{problem.title}</Link>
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
        {results.length === 0 && <div className="py-16 text-center">
          <p className="font-medium">{t('problems.noResults')}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t('blog.tryAgain')}</p>
          <button type="button" onClick={reset} className={`mt-4 min-h-11 rounded-sm px-3 text-sm underline underline-offset-4 ${focus}`}>{t('blog.reset')}</button>
        </div>}
      </section>
    </div>
  );
}
