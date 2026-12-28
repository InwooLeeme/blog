import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import matter from "gray-matter";

// 문제 모아보기가 가리키는 anchor 가 실제로 렌더링된 제목 id 인지 본다. `npm run build` 뒤에 실행한다.
const posts = new URL("../content/posts/", import.meta.url);
let checked = 0;
for (const file of readdirSync(posts).filter((name) => name.endsWith(".mdx"))) {
  const { data } = matter(readFileSync(new URL(file, posts), "utf8"));
  if (data.draft || !data.problems) continue;
  const html = readFileSync(new URL(`../.next/server/app/blog/${file.replace(/\.mdx$/, ".html")}`, import.meta.url), "utf8");
  for (const { title, anchor } of data.problems) {
    // anchor 가 비어 있으면 글 맨 위로 간다.
    if (!anchor) continue;
    assert.ok(new RegExp(`<h[1-6] [^>]*id="${anchor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(html), `${file}: ${title} 의 #${anchor} 가 없습니다`);
    checked++;
  }
}
assert.ok(checked > 0);
console.log(`Problem anchors: ${checked} verified`);

// 문제 목록은 모아보기와 검색만 쓴다. 다른 화면의 HTML·RSC 에 frontmatter 가 실려 가지 않아야 한다.
const built = new URL("../.next/server/app/", import.meta.url);
const screens = readdirSync(built, { recursive: true })
  .map((name) => name.replaceAll("\\", "/"))
  .filter((name) => /\.(html|rsc)$/.test(name) && !/^problems[./]/.test(name));
for (const name of screens) {
  const body = readFileSync(new URL(name.split("/").map(encodeURIComponent).join("/"), built), "utf8");
  assert.ok(!/\\?"problems\\?":/.test(body), `${name}: problems 목록이 실려 있습니다`);
}
console.log(`Problem lists: ${screens.length} files clean`);
