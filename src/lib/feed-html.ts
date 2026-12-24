import rehypeRaw from "rehype-raw";
import rehypeStringify from "rehype-stringify";
import remarkCjkFriendly from "remark-cjk-friendly";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

// MDX 본문을 RSS용 HTML로 변환 — JSX 커스텀 컴포넌트(Callout 등)는 원본 태그 그대로 통과되고,
// 코드 하이라이팅(rehype-pretty-code)·수식(katex)은 피드에서 별도 스타일시트를 못 불러오므로 적용하지 않는다.
const rssProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkCjkFriendly)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeStringify);

export function mdxToFeedHtml(content: string, site: string): string {
  const html = String(rssProcessor.processSync(content));
  // 사이트 내부 상대 경로(이미지·링크)는 피드 리더에서도 열리도록 절대 URL로 바꾼다.
  return html.replace(/(href|src)="\/(?!\/)/g, `$1="${site}/`);
}
