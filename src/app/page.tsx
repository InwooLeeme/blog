import { getAllPosts } from "@/lib/posts";
import JsonLd from "./components/JsonLd";
import { buildWebSiteJsonLd, buildPersonJsonLd } from "@/lib/jsonLd";
import type { Metadata } from "next";
import StarAtlasHero from "./components/home/StarAtlasHero";
import EditorialRecentPosts from "./components/home/EditorialRecentPosts";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const posts = getAllPosts();

  return (
    <>
      <JsonLd data={[buildWebSiteJsonLd(), buildPersonJsonLd()]} />
      <StarAtlasHero posts={posts} />
      <EditorialRecentPosts posts={posts} />
    </>
  );
}
