import type { MDXRemoteProps } from "next-mdx-remote/rsc";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypePrettyCode, { type Options as PrettyCodeOptions } from "rehype-pretty-code";
import rehypeKatex from "rehype-katex";
import { transformerNotationDiff } from "@shikijs/transformers";
import { bundledThemes } from "shiki/themes";
import { withAccessibleTokens } from "./accessible-color.ts";

type MdxOptions = NonNullable<MDXRemoteProps["options"]>["mdxOptions"];
type Transformer = NonNullable<PrettyCodeOptions["transformers"]>[number];

// 긴 코드를 서버 렌더링부터 접어 둔다. 하이드레이션 뒤에 접으면 해시 스크롤 위치가 밀린다.
const transformerLineCount: Transformer = {
  pre(node) {
    node.properties["data-lines"] = this.lines.length;
  },
};

// One 테마의 일부 토큰 색(주석, 문자열, 함수 이름 등)이 코드 블록 배경 대비 4.5:1에 못 미쳐서,
// 색상은 그대로 두고 밝기만 맞춘 사본을 쓴다.
const [oneDarkPro, oneLight] = await Promise.all([
  bundledThemes["one-dark-pro"]().then((m) => withAccessibleTokens(m.default)),
  bundledThemes["one-light"]().then((m) => withAccessibleTokens(m.default)),
]);

export const mdxOptions: MdxOptions = {
  remarkPlugins: [remarkGfm, remarkMath],
  rehypePlugins: [
    rehypeSlug,
    [
      rehypeAutolinkHeadings,
      {
        behavior: "append",
        properties: { className: ["anchor"], ariaLabel: "Link to section" },
      },
    ],
    [
      rehypePrettyCode,
      {
        theme: {
          dark: oneDarkPro,
          light: oneLight,
        },
        defaultLang: "plaintext",
        keepBackground: true,
        transformers: [transformerNotationDiff(), transformerLineCount],
      },
    ],
    rehypeKatex,
  ],
};
