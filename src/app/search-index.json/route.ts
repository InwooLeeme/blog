import { NextResponse } from "next/server";
import { getAllPosts } from "@/lib/posts";
import { getNoteSlugs, getNoteBySlug } from "@/lib/notes";
import { toNoteSearchItem, toSearchItem } from "@/lib/search-index";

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

  const noteItems = getNoteSlugs().map((slug) => toNoteSearchItem(slug, getNoteBySlug(slug)));

  return NextResponse.json([...postItems, ...noteItems]);
}
