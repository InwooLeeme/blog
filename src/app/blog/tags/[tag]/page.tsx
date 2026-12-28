import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAllPosts, getAllTags, getPostItemsByTag } from "@/lib/posts";
import PostRow, { postRowFocus } from "../../../components/PostRow";
import Tr from "../../../components/Tr";
import { shareMetadata } from "@/lib/share-metadata";

export function generateStaticParams() {
  const tags = getAllTags(getAllPosts());

  return tags.map((tag) => ({ tag }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ tag: string }>; }): Promise<Metadata> {
  const { tag: rawTag } = await params;
  const tag = decodeURIComponent(rawTag);
  const title = `#${tag}`;
  const description = `태그 "${tag}"로 분류된 게시글 목록입니다.`;
  const url = `/blog/tags/${rawTag}`;
  return {
    // 사이트 이름은 layout의 title template이 뒤에 붙인다.
    title,
    description,
    alternates: { canonical: url },
    ...shareMetadata({ title, description, url }),
  };
}

/** 태그 페이지 — 블로그 목록과 같은 한 줄 목록. 태그를 누르면 다른 태그 페이지로 이동한다. */
export default async function BlogTagPage({ params }: { params: Promise<{ tag: string }>; }) {
  const { tag: rawTag } = await params;
  const tag = decodeURIComponent(rawTag);

  const filtered = getPostItemsByTag(getAllPosts(), tag);
  if (filtered.length === 0) return notFound();

  return (
    <div className="mx-auto w-full max-w-4xl px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <Link href="/blog" className={`inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline ${postRowFocus}`}>
        <Tr id="blog.pageTitle" />
      </Link>
      <h1 className="mt-2 border-b pb-6 text-3xl font-bold tracking-tight sm:text-4xl">
        #{tag} <span className="ml-2 text-lg font-normal tabular-nums text-muted-foreground">{filtered.length}</span>
      </h1>
      <ol className="divide-y border-b">
        {filtered.map(({ slug, meta }) => (
          <li key={slug}>
            <PostRow
              slug={slug}
              meta={meta}
              renderTag={(item) => (
                <Link
                  key={item}
                  href={`/blog/tags/${encodeURIComponent(item)}`}
                  aria-current={item === tag ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-sm px-1 text-sm underline-offset-4 hover:text-foreground hover:underline aria-[current=page]:font-semibold aria-[current=page]:text-foreground ${postRowFocus}`}
                >
                  {item}
                </Link>
              )}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
