import { getAllPosts } from '@/lib/posts';
import BlogExplorer from './_components/BlogExplorer';
import { siteConfig } from '@/lib/site';
import type { Metadata } from 'next';

const title = '블로그 글';
const description = '개발 기록과 알고리즘 풀이 글을 종류와 태그로 찾아봅니다.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/blog' },
  openGraph: {
    type: 'website',
    siteName: siteConfig.name,
    locale: 'ko_KR',
    title,
    description,
    url: '/blog',
    images: '/opengraph-image',
  },
  twitter: { card: 'summary_large_image', title, description },
};

export default function BlogIndexPage() {
  // 문제 목록은 이 화면에서 쓰지 않으므로 브라우저로 보내지 않는다.
  const posts = getAllPosts().map(({ slug, meta }) => {
    const listMeta = { ...meta };
    delete listMeta.problems;
    return { slug, meta: listMeta };
  });
  return <BlogExplorer posts={posts} />;
}
