import type { Metadata } from 'next';
import { getAllPosts } from '@/lib/posts';
import { collectProblems } from '@/lib/problem-index';
import { siteConfig } from '@/lib/site';
import ProblemExplorer from './_components/ProblemExplorer';

// 필터가 있는 주소로 바로 들어오면 하이드레이션 전에 전체 목록이 보였다가 줄어들지 않게 잠깐 가린다.
// JS가 없으면 실행되지 않고, 번들을 못 받아도 CSS 애니메이션이 3초 뒤에 다시 보여 준다.
const hideUntilFiltered = `if(/[?&](platform|tag|q|shown)=/.test(location.search))document.documentElement.setAttribute('data-problem-filtering','')`;

const title = '문제 모아보기';
const description = '풀이 글에 정리한 AtCoder·LeetCode·JUNGOL·BOJ 문제를 플랫폼과 알고리즘 태그로 찾아봅니다.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/problems' },
  openGraph: {
    type: 'website',
    siteName: siteConfig.name,
    locale: 'ko_KR',
    title,
    description,
    url: '/problems',
    images: '/opengraph-image',
  },
  twitter: { card: 'summary_large_image', title, description },
};

export default function ProblemsPage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: hideUntilFiltered }} />
      <ProblemExplorer problems={collectProblems(getAllPosts())} />
    </>
  );
}
