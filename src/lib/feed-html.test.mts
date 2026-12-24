import assert from "node:assert/strict";
import test from "node:test";
import { mdxToFeedHtml } from "./feed-html.ts";

test("RSS 본문도 조사가 붙은 강조를 처리하고 내부 경로를 절대 URL로 바꾼다", () => {
  const html = mdxToFeedHtml("**큐(queue)**를 [쓴다](/notes).", "https://blog.test");
  assert.match(html, /<strong>큐\(queue\)<\/strong>를/);
  assert.match(html, /href="https:\/\/blog\.test\/notes"/);
});
