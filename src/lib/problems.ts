export type Problem = {
  platform: string;
  title: string;
  tags: string[];
  link: string;
  anchor: string;
};

const TAG_ALIASES = new Map([
  ["unionfind", "union_find"],
  ["bruteforce", "brute_force"],
]);

export function normalizeProblemTag(tag: string): string {
  const trimmed = tag.trim();
  return TAG_ALIASES.get(trimmed) ?? trimmed;
}

export function problemAnchor(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s가-힣-]/g, "")
    .replace(/\s+/g, "-");
}

/** 펜스 코드블록을 빈 줄로 바꾼다. 목록·인용 안에 들여 쓴 펜스도 포함한다. */
export function stripFencedCode(mdx: string): string {
  let fence = "";
  return mdx
    .split(/\r?\n/)
    .map((line) => {
      const marker = /^[ \t]*(?:>[ \t]*)*(`{3,}|~{3,})(.*)$/.exec(line);
      if (fence) {
        if (marker && marker[1].startsWith(fence) && !marker[2].trim()) fence = "";
        return "";
      }
      if (marker && !(marker[1][0] === "`" && marker[2].includes("`"))) {
        fence = marker[1];
        return "";
      }
      return line;
    })
    .join("\n");
}

const PROBLEM_META =
  /<ProblemMeta((?:\s+[\w-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|\{[^{}]*\}))?)*)\s*\/?>/g;
const ATTRIBUTE = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*["'`]?([^{}]*?)["'`]?\s*\})/g;

export function extractProblems(mdx: string): Problem[] {
  return [...stripFencedCode(mdx).matchAll(PROBLEM_META)].flatMap(([, source]) => {
    const attributes: Record<string, string> = {};
    for (const [, name, double, single, braced] of source.matchAll(ATTRIBUTE)) {
      attributes[name] = (double ?? single ?? braced).trim();
    }
    const { platform = "", title = "", tags = "", link = "" } = attributes;
    // 제목이 없는 카드는 앵커가 없어 가리킬 수 없다.
    if (!title) return [];
    return [
      {
        platform,
        title,
        tags: [...new Set(tags.split(",").map(normalizeProblemTag).filter(Boolean))],
        link,
        anchor: problemAnchor(title),
      },
    ];
  });
}

const BODY_TAG_LINE = /^[ \t]*[-*+][ \t]+(\*\*)?tags?\1[ \t]*:(.*)$/i;

/** 본문에 `- **tag** : a, b` 꼴의 목록으로 적은 알고리즘 태그. line은 1부터 센다. */
export function extractBodyTags(mdx: string): { tags: string[]; line: number }[] {
  return stripFencedCode(mdx)
    .split("\n")
    .flatMap((text, index) => {
      const match = BODY_TAG_LINE.exec(text);
      if (!match) return [];
      const tags = match[2].split(",").map(normalizeProblemTag).filter(Boolean);
      return [{ tags, line: index + 1 }];
    });
}
