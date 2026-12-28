import assert from "node:assert/strict";
import test from "node:test";
import { buildBlogPostingJsonLd } from "./jsonLd.ts";
import { siteConfig } from "./site.ts";

const image = (cover: string) =>
  buildBlogPostingJsonLd("slug", { title: "title", date: "2026-01-01", cover }).image;

test("buildBlogPostingJsonLd: 외부 주소 cover는 그대로 쓴다", () => {
  const cover = "https://inwooleeme.github.io/assets/projects/mcp_assistant_page.JPG";
  assert.equal(image(cover), cover);
});

test("buildBlogPostingJsonLd: /로 시작하는 cover는 사이트 주소를 붙인다", () => {
  assert.equal(image("/Atcoder_Thumbnail.png"), `${siteConfig.url}/Atcoder_Thumbnail.png`);
});

test("buildBlogPostingJsonLd: cover가 비면 글의 OG 이미지를 쓴다", () => {
  assert.equal(image(""), `${siteConfig.url}/blog/slug/opengraph-image`);
});
