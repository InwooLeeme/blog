import GraphPreview from "./graph/_components/GraphPreview";
import { buildGraphData } from "@/lib/graph";
import { getAllPosts } from "@/lib/posts";
import JsonLd from "./components/JsonLd";
import { buildWebSiteJsonLd, buildPersonJsonLd } from "@/lib/jsonLd";
import type { Metadata } from "next";
import EditorialHero from "./components/home/EditorialHero";
import EditorialRecentPosts from "./components/home/EditorialRecentPosts";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const posts = getAllPosts();

  return (
    <>
      <JsonLd data={[buildWebSiteJsonLd(), buildPersonJsonLd()]} />
      <EditorialHero />
      <EditorialRecentPosts posts={posts} />
      <GraphPreview data={buildGraphData()} />
    </>
  );
}
