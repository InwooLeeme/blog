#!/usr/bin/env node
// 오늘 저장한 백준 풀이(.cpp)를 모아 글 초안을 만든다: npm run new:boj -- <풀이 폴더>
// 파일 첫 줄은 "// 번호 제목 | 난이도 | 태그"(난이도·태그는 생략 가능), 이어지는 // 줄은 풀이 설명이다.
import fs from "node:fs";
import path from "node:path";
import { SUMMARY_TODO } from "./post-draft.mjs";

const TIERS = { B: "Bronze", S: "Silver", G: "Gold", P: "Platinum", D: "Diamond", R: "Ruby" };

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const uncomment = (line) => line.replace(/^\/\/\s?/, "");
const escapeMdx = (text) => text.replace(/(`+)[\s\S]*?\1|(\$+)[^$]+\2|[<{}]/g, (part) => (part.length === 1 ? `\\${part}` : part));

function readSolution(full) {
  const lines = fs.readFileSync(full, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/);
  const codeStart = lines.findIndex((line) => !line.startsWith("//"));
  const [head = "", ...memo] = lines.slice(0, codeStart).map(uncomment);
  const [name, ...rest] = head.split("|").map((part) => part.trim());
  const isTier = (text) => /^[BSGPDR][1-5]$/i.test(text);
  const [tier, tagText = ""] = rest.length === 1 && !isTier(rest[0]) ? ["", rest[0]] : rest;
  const match = name.match(/^(\d+)\s+(.+)$/);
  const level = (tier ?? "").toUpperCase();
  if (!match || (level && !isTier(level))) {
    fail(`${path.basename(full)}: 첫 줄을 "// 번호 제목 | 난이도(G4) | 태그" 형식으로 적어 주세요.`);
  }

  const [, number, title] = match;
  const tags = tagText.split(",").map((tag) => tag.trim()).filter(Boolean);
  const link = `https://www.acmicpc.net/problem/${number}`;
  const slug = title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
  const rank = level ? `[<Rank rank="${TIERS[level[0]]}" level="${level}" />] ` : "";
  const code = lines.slice(codeStart).join("\n").trim();

  return {
    number: Number(number),
    meta: { platform: "BOJ", title: `${number}번 ${title}`, link, tags, anchor: rank ? `-${slug}` : slug },
    body: [
      `## ${rank}${escapeMdx(title)}`,
      [tags.length ? `- **tag** : ${escapeMdx(tags.join(", "))}` : "", `- **link** : ${link}`].filter(Boolean).join("\n"),
      escapeMdx(memo.join("\n").trim()),
      `\`\`\`cpp showLineNumbers\n${code}\n\`\`\``,
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}

const dir = process.argv[2];
if (!dir || !fs.existsSync(dir)) fail("풀이 폴더를 알려 주세요: npm run new:boj -- <풀이 폴더>");

// sv-SE 로케일은 YYYY-MM-DD 형식이고, 이 컴퓨터의 시간대 기준 날짜를 준다.
const toDate = (date) => date.toLocaleDateString("sv-SE");
const today = toDate(new Date());
const solutions = fs
  .readdirSync(dir)
  .filter((file) => file.endsWith(".cpp"))
  .map((file) => path.join(dir, file))
  .filter((full) => toDate(fs.statSync(full).mtime) === today)
  .map(readSolution)
  .sort((a, b) => a.number - b.number);
if (solutions.length === 0) fail(`${dir} 에 오늘(${today}) 저장한 .cpp 파일이 없습니다.`);

const outPath = path.join(process.cwd(), "content", "posts", `boj_${today.replaceAll("-", "")}.mdx`);
if (fs.existsSync(outPath)) fail(`이미 존재합니다: ${path.relative(process.cwd(), outPath)}`);

const content = `---
title: "[BOJ] ${today} 문제풀이"
date: "${today}"
summary: "${SUMMARY_TODO}"
tags: [BOJ]
series: "BOJ 풀이 로그"
kind: "solve-log"
draft: true
cover: ""
problems:
${solutions.map(({ meta }) => `  - ${JSON.stringify(meta)}`).join("\n")}
---

${solutions.map(({ body }) => body).join("\n\n")}
`;
fs.writeFileSync(outPath, content, "utf8");
console.log(`생성됨: ${path.relative(process.cwd(), outPath)} (풀이 ${solutions.length}개, draft: true — summary를 채운 뒤 npm run publish)`);
