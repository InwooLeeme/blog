import { getAllPosts } from "@/lib/posts";
import JsonLd from "./components/JsonLd";
import { buildWebSiteJsonLd, buildPersonJsonLd } from "@/lib/jsonLd";
import type { Metadata } from "next";
import HomeBanner from "./components/home/HomeBanner";
import HomePosts from "./components/home/HomePosts";
import HomeSidebar from "./components/home/HomeSidebar";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const posts = getAllPosts();

  return (
    <>
      <JsonLd data={[buildWebSiteJsonLd(), buildPersonJsonLd()]} />
      <HomeBanner posts={posts} />
      <div className="mx-auto max-w-6xl gap-10 space-y-10 px-4 py-10 sm:px-6 lg:flex lg:space-y-0 lg:px-8">
        <HomeSidebar posts={posts} />
        <HomePosts posts={posts} />
      </div>
    </>
  );
}
