'use client';

import { useCallback } from 'react';
import { parseProblemFilters, serializeProblemFilters, type IndexedProblem, type ProblemFilters } from '@/lib/problem-index';
import { useScrollRestore } from '../../components/use-scroll-restore';
import { useUrlFilters } from '../../components/use-url-filters';

/** shown 은 "더 보기"로 펼친 개수. 블로그 목록처럼 주소에 적는다. */
export type ProblemLocation = ProblemFilters & { shown: string | null };

function serialize(search: string, filters: ProblemLocation): string {
  const params = new URLSearchParams(serializeProblemFilters(search, filters));
  if (filters.shown) params.set('shown', filters.shown);
  else params.delete('shown');
  const result = params.toString();
  return result ? `?${result}` : '';
}

export function useProblemFilters(problems: IndexedProblem[]) {
  const parse = useCallback((search: string): ProblemLocation => ({ ...parseProblemFilters(search, problems), shown: new URLSearchParams(search).get('shown') }), [problems]);
  const saveScroll = useScrollRestore('/problems', 'problem-scroll');
  const { filters, update } = useUrlFilters({ pathname: '/problems', parse, serialize, onLeave: saveScroll });

  return {
    filters,
    // 필터가 바뀌면 처음 개수로 돌아간다.
    update: (values: Partial<ProblemLocation>) => update(
      'q' in values || 'platform' in values || 'tag' in values ? { shown: null, ...values } : values,
      Object.keys(values).join() === 'q',
    ),
  };
}
