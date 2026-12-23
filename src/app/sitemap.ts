import type { MetadataRoute } from "next";
import { getAllPosts, getAllSeries, getAllTags } from "@/lib/posts";
import { getNoteSlugs } from "@/lib/notes";
import { siteConfig } from "@/lib/site";
import { collectProblems } from "@/lib/problem-index";

const base = siteConfig.url.replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/blog",
    "/blog/series",
    "/about",
    "/notes",
    "/playground",
    "/playground/effects",
    "/playground/pathfinding",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
  }));

  // 목록은 최신 글부터라 첫 문제의 날짜가 마지막으로 바뀐 날이다.
  const newestProblem = collectProblems(posts)[0];
  const problemRoute: MetadataRoute.Sitemap = [
    { url: `${base}/problems`, ...(newestProblem && { lastModified: new Date(newestProblem.date) }) },
  ];

  const postRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${base}/blog/${p.slug}`,
    lastModified: new Date(p.meta.date),
  }));

  const seriesRoutes: MetadataRoute.Sitemap = getAllSeries().map(({ series }) => ({
    url: `${base}/blog/series/${encodeURIComponent(series)}`,
  }));

  const tagRoutes: MetadataRoute.Sitemap = getAllTags(posts).map((tag) => ({
    url: `${base}/blog/tags/${encodeURIComponent(tag)}`,
  }));

  const noteRoutes: MetadataRoute.Sitemap = getNoteSlugs().map((slug) => ({
    url: `${base}/notes/${slug.map(encodeURIComponent).join("/")}`,
  }));

  return [
    ...staticRoutes,
    ...problemRoute,
    ...postRoutes,
    ...seriesRoutes,
    ...tagRoutes,
    ...noteRoutes,
  ];
}
