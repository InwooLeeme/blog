'use client';

import { useUrlFilters } from '../../components/use-url-filters';
import { useScrollRestore } from '../../components/use-scroll-restore';
import { parseBlogFilters, serializeBlogFilters, type BlogFilters } from './filter-posts';

/** 펼친 시리즈 묶음. 뒤로 돌아와도 펼친 채로 있도록 주소에 적는다. */
export type BlogLocation = BlogFilters & { open: string | null };

function parseBlogLocation(search: string): BlogLocation {
  return { ...parseBlogFilters(search), open: new URLSearchParams(search).get('open') || null };
}

export function useBlogLocation() {
  const saveScroll = useScrollRestore('/blog', 'blog-scroll');
  const { filters, update } = useUrlFilters({ pathname: '/blog', parse: parseBlogLocation, serialize: serializeBlogFilters, onLeave: saveScroll });

  return {
    ...filters,
    // 검색 조건이 바뀌면 더 보기와 펼침 상태는 처음으로 돌아간다.
    update: (values: Partial<BlogLocation>) => update(
      'q' in values || 'tag' in values || 'kind' in values ? { shown: null, open: null, ...values } : values,
      Object.keys(values).join() === 'q',
    ),
  };
}
