#!/usr/bin/env node
// draft 글을 골라 draft:false 로 바꾸고 PR → 필수 검사 → main 머지까지 진행한다(= Vercel 자동 배포).
// 글 작성은 직접, 발행(마지막 git 과정)만 자동화한다. 순서는 publish-flow.mjs 에 있다.
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { publishPost } from "./publish-flow.mjs";

// 질문할 때만 입력을 연다. 검사를 기다리는 동안 Ctrl+C 가 바로 먹도록 한다.
async function ask(question) {
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

const { status } = await publishPost({ cwd: process.cwd(), ask });
if (status === "stopped" || status === "failed") process.exitCode = 1;
