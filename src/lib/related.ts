import { getNoteBySlug, getNoteSlugs, type NoteItem } from "./notes.ts";
import { getPostKind } from "./post-display.ts";
import { getAllPosts, getPostTopics, getTopicWeight, type PostItem } from "./posts.ts";
import { extractProblems, type Problem } from "./problems.ts";
import { toTopics } from "./topics.ts";

/** 글의 주제와 겹치는 노트. 드문 주제가 많이 겹칠수록 앞에 온다. */
export function getRelatedNotes(slug: string, limit = 3): NoteItem[] {
  const post = getAllPosts().find((p) => p.slug === slug);
  if (!post) return [];
  const postTopics = getPostTopics(post);
  const titleOf = (note: NoteItem) => note.meta.title ?? note.slug.join("/");

  return getNoteSlugs()
    .map((noteSlug) => getNoteBySlug(noteSlug)!)
    .map((note) => ({
      note,
      score: [...toTopics(note.meta.topics ?? [])]
        .filter((topic) => postTopics.has(topic))
        .reduce((sum, topic) => sum + getTopicWeight(topic), 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || titleOf(a.note).localeCompare(titleOf(b.note)))
    .slice(0, limit)
    .map((x) => x.note);
}

export type NoteUsage = {
  post: PostItem;
  /** 주제가 문제 카드에서 온 경우 그 문제 */
  problem?: Problem;
};

/** 노트의 주제를 다룬 글. 알고리즘을 설명하는 아티클이 풀이 로그보다 앞서고, 그 안에서는 최신순. */
export function getNoteUsages(noteSlug: string[], limit = 5): NoteUsage[] {
  const topics = toTopics(getNoteBySlug(noteSlug)?.meta.topics ?? []);
  const matches = (tags: Iterable<string>) => [...tags].some((tag) => topics.has(tag));
  const isSolveLog = (post: PostItem) => Number(getPostKind(post.meta) === "solve-log");

  return getAllPosts()
    .filter((post) => matches(getPostTopics(post)))
    .sort(
      (a, b) =>
        isSolveLog(a) - isSolveLog(b) ||
        b.meta.date.localeCompare(a.meta.date) ||
        a.slug.localeCompare(b.slug),
    )
    .slice(0, limit)
    .map((post) => ({
      post,
      problem: extractProblems(post.content ?? "").find((p) => matches(toTopics(p.tags))),
    }));
}
