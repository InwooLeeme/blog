import type Fuse from "fuse.js";

export type SearchProblem = { title: string; anchor: string; tags: string[] };

export type SearchItem = {
  type: "post" | "note";
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  body: string;
  problems: SearchProblem[];
  /** 노트 코드의 함수·타입 이름 */
  identifiers?: string[];
};

/** 제목 아래에 보여 줄 일치 위치. start와 end가 같으면 강조할 구간이 없다. */
export type SearchMatch = {
  text: string;
  start: number;
  end: number;
  anchor?: string;
};

export type SearchResult = { item: SearchItem; match?: SearchMatch };

const RESULT_LIMIT = 20;
// 아주 긴 검색어는 RegExp 생성에서 예외가 난다.
const QUERY_LIMIT = 200;
const FUZZY_MIN_LENGTH = 4;
const FUZZY_THRESHOLD = 0.25;
const SNIPPET_BEFORE = 16;
const SNIPPET_AFTER = 64;

type Field = { text: string; lower: string };
type Range = [start: number, end: number];

function toField(value: string): Field {
  const text = value.normalize("NFKC").replace(/\s+/g, " ").trim();
  // 강조 구간의 위치가 어긋나지 않게 길이가 변하는 소문자 변환은 건너뛴다.
  const lower = Array.from(text, (char) => {
    const lowered = char.toLowerCase();
    return lowered.length === char.length ? lowered : char;
  }).join("");
  return { text, lower };
}

const squash = (value: string) => value.replace(/[\s_-]+/g, "");
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 그대로 찾고, 없으면 공백·`_`·`-` 차이를 무시하고 단어 첫머리에서만 다시 찾는다. */
function createFinder(needle: string) {
  const compact = squash(needle);
  const loose =
    compact.length > 1
      ? new RegExp(
          `(?<![\\p{L}\\p{N}])${Array.from(compact, escapeRegExp).join("[ _-]?")}`,
          "u",
        )
      : null;

  return ({ lower }: Field): Range | null => {
    const index = lower.indexOf(needle);
    if (index >= 0) return [index, index + needle.length];
    const match = loose?.exec(lower);
    return match ? [match.index, match.index + match[0].length] : null;
  };
}

function snippet({ text }: Field, [start, end]: Range): SearchMatch {
  let from = Math.max(0, start - SNIPPET_BEFORE);
  let to = Math.min(text.length, end + SNIPPET_AFTER);
  // 서로게이트 쌍 가운데를 자르지 않는다.
  if (/[\uDC00-\uDFFF]/.test(text.charAt(from))) from -= 1;
  if (/[\uDC00-\uDFFF]/.test(text.charAt(to))) to += 1;
  const prefix = from > 0 ? "…" : "";
  return {
    text: `${prefix}${text.slice(from, to)}${to < text.length ? "…" : ""}`,
    start: start - from + prefix.length,
    end: end - from + prefix.length,
  };
}

function prepare(item: SearchItem) {
  return {
    item,
    title: toField(item.title),
    summary: toField(item.summary),
    body: toField(item.body),
    tags: item.tags.map(toField),
    identifiers: (item.identifiers ?? []).map(toField),
    problems: item.problems.map((problem) => ({
      anchor: problem.anchor,
      title: toField(problem.title),
      tags: problem.tags.map(toField),
    })),
  };
}

type Prepared = ReturnType<typeof prepare>;
type PreparedProblem = Prepared["problems"][number];

function problemMatch({ title, anchor }: PreparedProblem, range: Range | null): SearchMatch {
  const [start, end] = range ?? [0, 0];
  return { text: title.text, start, end, anchor };
}

function createLiteralMatcher(query: string) {
  const phrase = createFinder(query);
  const terms = query.split(" ").map(createFinder);
  const exact = squash(query);
  const has = (field: Field) => phrase(field) !== null;

  // 흔한 낱말에 코드가 걸리지 않게 이름 전체나 앞부분만 받고, 순위는 가장 낮게 둔다.
  const byIdentifier = (identifiers: Field[]) => {
    const found =
      identifiers.find(({ lower }) => squash(lower) === exact) ??
      (exact.length >= FUZZY_MIN_LENGTH
        ? identifiers.find(({ lower }) => squash(lower).startsWith(exact))
        : undefined);
    const range = found && phrase(found);
    return found && range ? { score: 0, match: snippet(found, range) } : null;
  };

  return (entry: Prepared): { score: number; match?: SearchMatch } | null => {
    const { title, summary, body, tags, identifiers, problems } = entry;

    if (exact && squash(title.lower) === exact) return { score: 12 };
    if (has(title)) return { score: 11 };

    const titled = problems.filter((problem) => has(problem.title));
    if (titled.length) {
      // "D - " 같은 문제 번호를 뺀 제목이 검색어와 같은 문제를 먼저 고른다.
      const best =
        titled.find((p) => squash(p.title.lower.replace(/^[a-z] - /, "")) === exact) ?? titled[0];
      return { score: 10, match: problemMatch(best, phrase(best.title)) };
    }

    // 글의 순서는 그대로 두고, 별칭이 검색어와 똑같은 노트만 앞세운다.
    if (entry.item.type === "note" && tags.some((tag) => squash(tag.lower) === exact)) {
      return { score: 9.5 };
    }
    if (tags.some(has)) return { score: 9 };
    const tagged = problems.find((problem) => problem.tags.some(has));
    if (tagged) return { score: 9, match: problemMatch(tagged, null) };

    const inSummary = phrase(summary);
    if (inSummary) return { score: 8, match: snippet(summary, inSummary) };
    const inBody = phrase(body);
    if (inBody) return { score: 7, match: snippet(body, inBody) };

    const allTags = [...tags, ...problems.flatMap((problem) => problem.tags)];
    const fields = [title, summary, body, ...allTags, ...problems.map((p) => p.title)];
    if (!terms.every((term) => fields.some((field) => term(field)))) return byIdentifier(identifiers);

    const all = (field: Field) => terms.every((term) => term(field));
    if (all(title)) return { score: 5 };

    const missing = terms.filter((term) => !term(title));
    const count = (problem: PreparedProblem) =>
      missing.filter((term) => term(problem.title)).length;
    const best = problems.reduce<PreparedProblem | undefined>(
      (top, problem) => (count(problem) > (top ? count(top) : 0) ? problem : top),
      undefined,
    );
    const score = problems.some((p) => all(p.title))
      ? 4
      : terms.every((term) => allTags.some((tag) => term(tag)))
        ? 3
        : all(summary)
          ? 2
          : 1;
    if (best) {
      const range = missing.map((term) => term(best.title)).find(Boolean) ?? null;
      return { score, match: problemMatch(best, range) };
    }
    for (const field of [summary, body]) {
      for (const term of missing) {
        const range = term(field);
        if (range) return { score, match: snippet(field, range) };
      }
    }
    return { score };
  };
}

/** Fuse는 다이얼로그를 열 때 따로 불러오므로 생성자를 받아 쓴다. */
export function createSearcher(items: SearchItem[], FuseClass: typeof Fuse) {
  const prepared = items.map(prepare);
  // 본문까지 흐리게 찾으면 무관한 글이 섞여 제목·태그·문제 제목의 오타만 받아 준다.
  const fuzzy = new FuseClass(items, {
    keys: ["title", "tags", "problems.title"],
    threshold: FUZZY_THRESHOLD,
    ignoreLocation: true,
    includeMatches: true,
  });

  return (input: string): SearchResult[] => {
    const query = toField(input.slice(0, QUERY_LIMIT * 2))
      .lower.slice(0, QUERY_LIMIT)
      .replace(/[\uD800-\uDBFF]$/, "")
      .trim();
    if (!squash(query)) return [];

    const match = createLiteralMatcher(query);
    const literal = prepared.flatMap((entry) => {
      const found = match(entry);
      return found ? [{ ...found, item: entry.item }] : [];
    });
    if (literal.length) {
      // 노트가 글을 밀어내지 않게 개수 제한은 글에만 둔다.
      let posts = 0;
      // sort는 안정 정렬이라 같은 점수는 색인 순서(최신 글 먼저)를 지킨다.
      return literal
        .sort((a, b) => b.score - a.score)
        .filter(({ item }) => item.type === "note" || posts++ < RESULT_LIMIT)
        .map(({ item, match }) => ({ item, match }));
    }

    if (query.length < FUZZY_MIN_LENGTH) return [];
    return fuzzy.search(query, { limit: RESULT_LIMIT }).map(({ item, matches }) => {
      const hit = matches?.[0];
      const problem =
        hit?.key === "problems.title" ? item.problems[hit.refIndex ?? 0] : undefined;
      return {
        item,
        match: problem
          ? { text: problem.title, start: 0, end: 0, anchor: problem.anchor }
          : undefined,
      };
    });
  };
}

export function resultHref({ item, match }: SearchResult): string {
  const path = item.type === "note" ? `/notes/${item.slug}` : `/blog/${item.slug}`;
  return match?.anchor ? `${path}#${match.anchor}` : path;
}
