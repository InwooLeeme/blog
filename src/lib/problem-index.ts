import { extractProblems, normalizeProblemTag, type Problem } from "./problems.ts";
import type { PostItem } from "./posts.ts";

export type IndexedProblem = Problem & { slug: string; postTitle: string; date: string };
export type ProblemFilters = { platform: string | null; tag: string | null; q: string };
export type ProblemFacet = { value: string; count: number };

export const MAX_QUERY_LENGTH = 100;
export const PROBLEM_PAGE_SIZE = 30;

export function formatProblemTag(tag: string): string {
  return tag.replace(/_/g, " ");
}

export function problemTagHref(tag: string): string {
  return `/problems?tag=${encodeURIComponent(tag)}`;
}

/** 최신 글부터, 글 안에서는 본문 순서대로. 같은 문제라도 다른 글의 카드는 따로 남긴다. */
export function collectProblems(posts: PostItem[]): IndexedProblem[] {
  return posts
    .filter((post) => !post.meta.draft)
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date) || a.slug.localeCompare(b.slug))
    .flatMap(({ slug, meta, content = "" }) => {
      const listed: Problem[] = (meta.problems ?? []).map(({ platform, title, link = "", tags = [], anchor = "" }) => ({
        platform,
        title,
        tags: tags.map(normalizeProblemTag),
        link,
        anchor,
      }));
      const cards = new Map(
        [...extractProblems(content), ...listed].map((problem) => [JSON.stringify(problem), problem]),
      );
      return [...cards.values()].map((problem) => ({
        ...problem,
        slug,
        postTitle: meta.title,
        date: meta.date,
      }));
    });
}

/** 많이 쓰인 순. 건수가 같으면 이름순. */
function countValues(values: string[]): ProblemFacet[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, "en"));
}

const normalizeText = (text: string) => text.normalize("NFKC").toLowerCase();

export function filterProblems(problems: IndexedProblem[], { platform, tag, q }: ProblemFilters) {
  const terms = normalizeText(q).split(/\s+/).filter(Boolean);
  return problems.filter((problem) => {
    const text = normalizeText(
      [problem.title, ...problem.tags, ...problem.tags.map(formatProblemTag)].join(" "),
    );
    return (
      (!platform || problem.platform === platform) &&
      (!tag || problem.tags.includes(tag)) &&
      terms.every((term) => text.includes(term))
    );
  });
}

/**
 * 필터 버튼과 건수. 각 건수는 그 버튼을 눌렀을 때 나올 결과 수이고,
 * 순서는 필터와 상관없이 전체 빈도를 따라 버튼이 자리를 바꾸지 않는다.
 */
export function getProblemFacets(problems: IndexedProblem[], filters: ProblemFilters) {
  const countBy = (values: string[]) => new Map(countValues(values).map((f) => [f.value, f.count]));
  const forPlatforms = filterProblems(problems, { ...filters, platform: null });
  const forTags = filterProblems(problems, { ...filters, tag: null });
  const platformCounts = countBy(forPlatforms.map((p) => p.platform));
  const tagCounts = countBy(forTags.flatMap((p) => p.tags));

  return {
    allPlatforms: forPlatforms.length,
    platforms: countValues(problems.map((p) => p.platform)).map(({ value }) => ({
      value,
      count: platformCounts.get(value) ?? 0,
    })),
    allTags: forTags.length,
    tags: countValues(problems.flatMap((p) => p.tags))
      .map(({ value }) => ({ value, count: tagCounts.get(value) ?? 0 }))
      .filter(({ value, count }) => count > 0 || value === filters.tag),
  };
}

/** 목록에 없는 플랫폼·태그는 무시한다. */
export function parseProblemFilters(search: string, problems: IndexedProblem[]): ProblemFilters {
  const params = new URLSearchParams(search);
  const platform = params.get("platform");
  const tag = params.get("tag");
  return {
    platform: problems.some((p) => p.platform === platform) ? platform : null,
    tag: tag !== null && problems.some((p) => p.tags.includes(tag)) ? tag : null,
    q: (params.get("q") ?? "").slice(0, MAX_QUERY_LENGTH),
  };
}

/** 필터 외의 매개변수는 그대로 두고 주소의 검색 문자열을 만든다. */
export function serializeProblemFilters(search: string, filters: ProblemFilters): string {
  const params = new URLSearchParams(search);
  for (const key of ["platform", "tag", "q"] as const) {
    const value = filters[key];
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const result = params.toString();
  return result ? `?${result}` : "";
}
