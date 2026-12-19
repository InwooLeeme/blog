#!/usr/bin/env node
// AWS SAA 학습 기록 글 초안을 만든다: 다음 회차 번호, 오늘 날짜, 시리즈, 기본 태그(AWS, SAA)가 채워진 draft.
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import fs from "node:fs";
import path from "node:path";
import { buildSaaPost, nextSaaNumber, saaSlug, saaTags } from "./saa-post.mjs";

const POSTS_DIR = path.join(process.cwd(), "content", "posts");
// question() 대신 줄 단위로 읽어야 입력을 파이프로 넘겨도(`printf ... | npm run new:saa`) 끝까지 읽힌다.
const rl = createInterface({ input: stdin });
const lines = rl[Symbol.asyncIterator]();
const ask = async (question, fallback = "") => {
  stdout.write(fallback ? `${question} (${fallback}): ` : `${question}: `);
  const { value = "" } = await lines.next();
  return value.trim() || fallback;
};

const number = nextSaaNumber(fs.readdirSync(POSTS_DIR));
const slug = saaSlug(number);
console.log(`다음 글: ${slug}.mdx`);

// sv-SE 로케일은 YYYY-MM-DD 형식이고, 이 컴퓨터의 시간대 기준 날짜를 준다.
const date = await ask("날짜 (YYYY-MM-DD)", new Date().toLocaleDateString("sv-SE"));
const studied = await ask("오늘 들은 섹션 번호 (예: 8)");
const reviewed = await ask("복습한 섹션 번호 (없으면 Enter)");
const subtitle = await ask("제목 부제 (예: ELB와 Auto Scaling)", "TODO");
const extraTags = await ask("주제 태그 (콤마 구분, AWS·SAA는 자동, 예: ELB, ASG)");
rl.close();

const outPath = path.join(POSTS_DIR, `${slug}.mdx`);
if (fs.existsSync(outPath)) {
  console.log(`이미 존재합니다: ${path.relative(process.cwd(), outPath)}`);
  process.exit(1);
}
fs.writeFileSync(outPath, buildSaaPost({ number, date, subtitle, studied, reviewed, tags: saaTags(extraTags) }), "utf8");
console.log(`생성됨: ${path.relative(process.cwd(), outPath)} (draft: true — 다 쓰면 npm run publish)`);
