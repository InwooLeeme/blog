import type { Metadata } from 'next';
import { getAllPosts } from '@/lib/posts';
import { collectProblems } from '@/lib/problem-index';
import { siteConfig } from '@/lib/site';
import ProblemExplorer from './_components/ProblemExplorer';

const title = '문제 모아보기';
const description = '풀이 글에 정리한 AtCoder·LeetCode 문제를 플랫폼과 알고리즘 태그로 찾아봅니다.';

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
  return <ProblemExplorer problems={collectProblems(getAllPosts())} />;
}
