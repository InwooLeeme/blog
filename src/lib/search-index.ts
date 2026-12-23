import { extractProblems, stripFencedCode } from "./problems.ts";
import type { SearchItem } from "./search.ts";

const ATTRIBUTE_VALUE = String.raw`"[^"]*"|'[^']*'|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}`;
const TAG = new RegExp(
  String.raw`<\/?([A-Za-z][\w.:-]*)((?:\s+[A-Za-z_:][\w:.-]*(?:\s*=\s*(?:${ATTRIBUTE_VALUE}))?)*)\s*\/?\s*>`,
  "g",
);
// 화면에 글자로 보이는 속성만 본문에 남긴다.
const COMMON_VISIBLE = ["title", "term", "alt"];
const COMPONENT_VISIBLE: Record<string, string[]> = {
  Complexity: ["time", "space"],
  Rank: ["level"],
};
const STRING_ATTRIBUTE = /\s([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
// 링크 글자에는 대괄호가 한 번 겹칠 수 있고, 주소에는 괄호가 들어갈 수 있다.
const LINK_TEXT = String.raw`\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\((?:[^()]|\([^()]*\))*\)`;
const IMAGE = new RegExp(`!${LINK_TEXT}`, "g");
const LINK = new RegExp(LINK_TEXT, "g");
const CODE_OR_MATH =
  /(`+)([^\n]*?[^`\n])\1(?!`)|(?<!\\)\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\.|[^$\\\n])+)\$/g;
const ENTITIES: Record<string, string> = { lt: "<", gt: ">", amp: "&", quot: '"', nbsp: " " };

/** MDX 본문을 검색용 평문으로 바꾼다. 코드블록은 버리고 인라인 코드와 수식은 내용만 남긴다. */
export function toSearchText(mdx: string): string {
  const kept: string[] = [];
  return stripFencedCode(mdx)
    .replace(CODE_OR_MATH, (_match, _tick, code, block, inline) => {
      kept.push(code ?? block ?? inline);
      return `\u0000${kept.length - 1}\u0000`;
    })
    .replace(/\{\/\*[\s\S]*?\*\/\}|<!--[\s\S]*?-->/g, " ")
    .replace(TAG, (_match, name: string, attributes: string) => {
      if (name === "ProblemMeta") return " ";
      const names = [...COMMON_VISIBLE, ...(COMPONENT_VISIBLE[name] ?? [])];
      const visible = [...attributes.matchAll(STRING_ATTRIBUTE)]
        .filter((m) => names.includes(m[1]))
        .map((m) => m[2] ?? m[3]);
      // 등급 표시는 "[G3]"처럼 글 속에 붙여 쓴다.
      if (name === "Rank") return visible.join(" ");
      if (visible.length) return ` ${visible.join(" ")} `;
      return name === "span" ? "" : " ";
    })
    .replace(IMAGE, " ")
    .replace(LINK, "$1")
    .replace(/^[ \t]*(?:>[ \t]*)+/gm, "")
    .replace(/^[ \t]*(?:#{1,6}|[-+*]|\d+\.)[ \t]+/gm, "")
    .replace(/^[ \t|:-]+$/gm, " ")
    .replace(/(?<!\\)\|/g, " ")
    .replace(/(?<!\\)(?:\*+|~~)/g, "")
    .replace(/(?<![\p{L}\p{N}_\\])(_{1,2})(?=\S)([^_\n]*?[^_\s\\])\1(?![\p{L}\p{N}_])/gu, "$2")
    .replace(/\\([\\`*_{}[\]()#+\-.!<>|$~])/g, "$1")
    .replace(/&(lt|gt|amp|quot|nbsp);/g, (_match, name: string) => ENTITIES[name])
    .replace(/\u0000(\d+)\u0000/g, (_match, index) => kept[Number(index)])
    .replace(/\s+/g, " ")
    .trim();
}

type Source = Pick<SearchItem, "type" | "slug" | "title" | "summary" | "tags"> & {
  content?: string;
};

export function toSearchItem({ content = "", ...item }: Source): SearchItem {
  return {
    ...item,
    body: toSearchText(content),
    problems: extractProblems(content).map(({ title, anchor, tags }) => ({ title, anchor, tags })),
  };
}
