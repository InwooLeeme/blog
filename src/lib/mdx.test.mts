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

async function render(source: string) {
  return String(
    await unified()
      .use(remarkParse)
      .use(mdxOptions?.remarkPlugins ?? [])
      .use(remarkRehype)
      .use(mdxOptions?.rehypePlugins ?? [])
      .use(rehypeStringify)
      .process(source),
  );
}

test("문장부호로 끝나는 강조 뒤에 조사가 붙어도 강조로 처리한다", async () => {
  assert.match(await render("**우선순위 큐(최소 힙)**를 쓴다."), /<strong>우선순위 큐\(최소 힙\)<\/strong>를/);
  assert.match(await render("**“배열”**이라는 전제"), /<strong>“배열”<\/strong>이라는/);
  assert.match(await render("**앞(front)**에, 뒤는 **뒤(back)**에"), /<strong>앞\(front\)<\/strong>에, 뒤는 <strong>뒤\(back\)<\/strong>에/);
  assert.match(await render("*덱(deque)*으로"), /<em>덱\(deque\)<\/em>으로/);
});

test("강조가 아닌 별표와 물결표는 글자 그대로 남는다", async () => {
  for (const source of ["** 띄어 쓴 것**", "~~켜줘, ~~실행해줘", "`**코드(a)**를`"]) {
    assert.doesNotMatch(await render(source), /<(strong|em|del)>/);
  }
});
