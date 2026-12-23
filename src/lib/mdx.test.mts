import assert from "node:assert/strict";
import test from "node:test";
import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { mdxOptions } from "./mdx.ts";

test("코드블록의 pre에 줄 수가 실려 서버에서부터 접을 수 있다", async () => {
  const lines = Array.from({ length: 25 }, (_, i) => `int v${i};`);
  const html = String(
    await unified()
      .use(remarkParse)
      .use(mdxOptions?.remarkPlugins ?? [])
      .use(remarkRehype)
      .use(mdxOptions?.rehypePlugins ?? [])
      .use(rehypeStringify)
      .process(["```cpp showLineNumbers", ...lines, "```"].join("\n")),
  );

  assert.match(html, /<pre[^>]* data-lines="25"/);
  assert.equal(html.match(/<span data-line=""/g)?.length, 25);
});
