'use client';

import { useCallback } from 'react';
import { parseProblemFilters, serializeProblemFilters, type IndexedProblem } from '@/lib/problem-index';
import { useUrlFilters } from '../../components/use-url-filters';

export function useProblemFilters(problems: IndexedProblem[]) {
  const parse = useCallback((search: string) => parseProblemFilters(search, problems), [problems]);
  return useUrlFilters({ pathname: '/problems', parse, serialize: serializeProblemFilters });
}
