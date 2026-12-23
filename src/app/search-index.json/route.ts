import { NextResponse } from "next/server";
import { getAllPosts } from "@/lib/posts";
import { getNoteSlugs, getNoteBySlug } from "@/lib/notes";
import { toSearchItem } from "@/lib/search-index";

export const dynamic = "force-static";

export function GET() {
  const postItems = getAllPosts().map(({ slug, meta, content }) =>
    toSearchItem({
      type: "post",
      slug,
      title: meta.title,
      summary: meta.summary ?? "",
      tags: meta.tags ?? [],
      content,
    }),
  );

  const noteItems = getNoteSlugs().map((slug) => {
    const note = getNoteBySlug(slug);
    return toSearchItem({
      type: "note",
      slug: slug.map(encodeURIComponent).join("/"),
      title: note?.meta.title ?? slug[slug.length - 1],
      summary: note?.meta.description ?? "",
      tags: [],
      content: note?.content,
    });
  });

  return NextResponse.json([...postItems, ...noteItems]);
}
