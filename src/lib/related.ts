import { serialize } from "next-mdx-remote/serialize";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { stripRedundantLeadHeading } from "./mdx-heading.ts";
import { getNoteBySlug, getNoteSlugs, type NoteItem } from "./notes.ts";
import { getPostKind } from "./post-display.ts";
import { getAllPosts, getPostTopics, getTopicWeight, type PostItem } from "./posts.ts";
import { extractBodyTags, extractProblems, type Problem } from "./problems.ts";
import { toTopics } from "./topics.ts";

/** 글의 주제와 겹치는 노트. 점수순이되, 앞의 노트가 이미 다룬 주제만 겹치는 노트는 뒤로 미룬다. */
export function getRelatedNotes(slug: string, limit = 4): NoteItem[] {
  const notes = getNoteSlugs().map((noteSlug) => getNoteBySlug(noteSlug)!);
  return rankNotes(getAllPosts(), slug, notes, limit);
}

export function rankNotes(posts: PostItem[], slug: string, notes: NoteItem[], limit = 3): NoteItem[] {
  const post = posts.find((p) => p.slug === slug);
  if (!post) return [];
  const postTopics = getPostTopics(post);
  const titleOf = (note: NoteItem) => note.meta.title ?? note.slug.join("/");

  const ranked = notes
    .map((note) => {
      const shared = [...toTopics(note.meta.topics ?? [])].filter((topic) => postTopics.has(topic));
      const score = shared.reduce((sum, topic) => sum + getTopicWeight(topic, posts), 0);
      return { note, shared, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || titleOf(a.note).localeCompare(titleOf(b.note)));

  const covered = new Set<string>();
  const fresh: NoteItem[] = [];
  const repeated: NoteItem[] = [];
  for (const { note, shared } of ranked) {
    (shared.some((topic) => !covered.has(topic)) ? fresh : repeated).push(note);
    shared.forEach((topic) => covered.add(topic));
  }
  return [...fresh, ...repeated].slice(0, limit);
}

export type NoteUsage = {
  post: PostItem;
  /** 주제가 문제 카드에서 온 경우 그 문제 */
  problem?: Problem;
  /** 글 안에서 주제가 나온 위치 */
  anchor?: string;
};

const hasTopic = (tags: Iterable<string>, topics: Set<string>) =>
  [...toTopics([...tags])].some((tag) => topics.has(tag));

/** 알고리즘을 설명하는 아티클이 풀이 로그보다 앞서고, 그 안에서는 최신순. */
export function rankUsagePosts(posts: PostItem[], topics: Set<string>): PostItem[] {
  const isSolveLog = (post: PostItem) => Number(getPostKind(post.meta) === "solve-log");

  return posts
    .filter((post) => [...getPostTopics(post)].some((topic) => topics.has(topic)))
    .sort(
      (a, b) =>
        isSolveLog(a) - isSolveLog(b) ||
        b.meta.date.localeCompare(a.meta.date) ||
        a.slug.localeCompare(b.slug),
    );
}

type Heading = { id: string; line: number };
type HastNode = {
  tagName?: string;
  properties?: { id?: unknown };
  position?: { start: { line: number } };
  children?: HastNode[];
};

/** 글 페이지와 같은 rehype-slug를 돌려 실제로 렌더링되는 제목 id를 얻는다. */
async function getHeadings(source: string): Promise<Heading[]> {
  const headings: Heading[] = [];
  const collect = () => (tree: HastNode) => {
    const visit = (node: HastNode) => {
      if (/^h[1-6]$/.test(node.tagName ?? "") && node.position) {
        headings.push({ id: String(node.properties?.id), line: node.position.start.line });
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
  await serialize(source, {
    mdxOptions: { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [rehypeSlug, collect] },
  });
  return headings;
}

/** 주제가 처음 적힌 본문 태그 줄 바로 앞 제목의 id */
async function findTagAnchor(post: PostItem, topics: Set<string>): Promise<string | undefined> {
  const source = stripRedundantLeadHeading(post.content ?? "", post.meta);
  const tagLine = extractBodyTags(source).find((line) => hasTopic(line.tags, topics));
  if (!tagLine) return undefined;
  return (await getHeadings(source)).findLast((heading) => heading.line < tagLine.line)?.id;
}

/** 노트의 주제를 다룬 글 중 앞의 몇 개와 전체 개수 */
export async function getNoteUsages(
  noteSlug: string[],
  limit = 5,
): Promise<{ usages: NoteUsage[]; total: number }> {
  const topics = toTopics(getNoteBySlug(noteSlug)?.meta.topics ?? []);
  const posts = rankUsagePosts(getAllPosts(), topics);
  const usages = await Promise.all(
    posts.slice(0, limit).map(async (post) => {
      const problem = extractProblems(post.content ?? "").find((p) => hasTopic(p.tags, topics));
      return { post, problem, anchor: problem?.anchor ?? (await findTagAnchor(post, topics)) };
    }),
  );
  return { usages, total: posts.length };
}
