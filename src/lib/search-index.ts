import { extractProblems, stripFencedCode } from "./problems.ts";
import type { SearchItem } from "./search.ts";

const ATTRIBUTE_VALUE = String.raw`"[^"]*"|'[^']*'|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}`;
const TAG = new RegExp(
  String.raw`<\/?([A-Za-z][\w.:-]*)((?:\s+[A-Za-z_:][\w:.-]*(?:\s*=\s*(?:${ATTRIBUTE_VALUE}))?)*)\s*\/?\s*>`,
  "g",
);
// 화면에 글자로 보이는 속성만 본문에 남긴다.
const VISIBLE_ATTRIBUTE = /\s(?:title|term|alt)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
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
      const visible = [...attributes.matchAll(VISIBLE_ATTRIBUTE)].map((m) => m[1] ?? m[2]);
      if (visible.length) return ` ${visible.join(" ")} `;
      return name === "span" ? "" : " ";
    })
    .replace(/!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)/g, " ")
    .replace(/\[([^\]]*)\]\((?:[^()]|\([^()]*\))*\)/g, "$1")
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
