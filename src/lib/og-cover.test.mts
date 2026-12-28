import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { isShareCover } from "./og-cover.ts";

const png = (width: number, height: number) => {
  const data = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(data);
  data.writeUInt32BE(width, 16);
  data.writeUInt32BE(height, 20);
  return data;
};

test("PNG 이고 1200×630 비율에 가까운 표지만 공유 이미지로 쓴다", () => {
  for (const [width, height] of [[1200, 630], [768, 401], [2400, 1260]]) assert.ok(isShareCover(png(width, height)), `${width}x${height}`);
  for (const [width, height] of [[911, 792], [1276, 1233], [1920, 901], [630, 1200]]) assert.ok(!isShareCover(png(width, height)), `${width}x${height}`);
  assert.ok(!isShareCover(Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...Array(30).fill(0)])), "JPEG");
  assert.ok(!isShareCover(Buffer.alloc(0)));
});

test("저장소의 표지: 처음부터 로컬이던 것은 그대로 쓰고, 화면 캡처는 제목 카드로 넘긴다", () => {
  const read = (file: string) => readFileSync(new URL(`../../public/${file}`, import.meta.url));
  for (const file of ["Atcoder_Thumbnail.png", "nextjs_dynamic_params_cover.png"]) assert.ok(isShareCover(read(file)), file);
  for (const file of ["projects/LightHouse.png", "projects/database-nasdaq-page.png", "projects/mcp_assistant_page.JPG"]) {
    assert.ok(!isShareCover(read(file)), file);
  }
});
