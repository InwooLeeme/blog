import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

// 빌드한 모든 페이지의 공유 미리보기 값을 본다. `npm run build` 뒤에 실행한다.
const root = new URL("../.next/server/app/", import.meta.url);
const pages = readdirSync(root, { recursive: true })
  .map((file) => file.replaceAll("\\", "/"))
  .filter((file) => file.endsWith(".html") && !/(^|\/)_/.test(file));

const meta = (html, key) => html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))?.[1];

for (const file of pages) {
  const html = readFileSync(new URL(file.split("/").map(encodeURIComponent).join("/"), root), "utf8");
  for (const key of ["og:title", "og:url", "og:image", "twitter:title", "twitter:image"]) {
    assert.ok(meta(html, key), `${file}: ${key} 가 없습니다`);
  }
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (canonical) assert.equal(meta(html, "og:url"), canonical, `${file}: og:url 이 canonical 과 다릅니다`);
  if (file !== "index.html") {
    assert.notEqual(meta(html, "og:title"), meta(readFileSync(new URL("index.html", root), "utf8"), "og:title"), `${file}: og:title 이 사이트 기본값입니다`);
  }
}
assert.ok(pages.length > 100, `확인한 페이지가 ${pages.length}개뿐입니다`);
console.log(`Share metadata: ${pages.length} pages verified`);
