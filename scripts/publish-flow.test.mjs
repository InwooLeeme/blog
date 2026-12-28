import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createRunner, publishPost, undraft } from "./publish-flow.mjs";

const PR_URL = "https://github.com/example/blog/pull/7";
const BRANCH = "post/my_post";
const REL = "content/posts/my_post.mdx";
const DRAFT = '---\ntitle: "새 글: 제목"\nsummary: "요약"\ndraft: true\n---\n\n본문\n\ndraft: true\n';

const raw = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const ok = (stdout = "") => ({ status: 0, stdout, stderr: "" });
const fail = (stderr) => ({ status: 1, stdout: "", stderr });
const NO_CHECKS = fail(`no required checks reported on the '${BRANCH}' branch`);
const checks = (bucket) => ok(JSON.stringify([{ name: "Lint, test, build and bundle checks", bucket, link: "https://example.com/run" }]));

/** bare 저장소(origin)와 작업 저장소, 가짜 gh 를 만든다. */
function setup(t, { checkResults = [checks("pass")], gh: overrides = {}, answers = ["1", "y"] } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "publish-flow-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const origin = path.join(root, "origin.git");
  const work = path.join(root, "work");
  const server = path.join(root, "server");
  const clone = (dir) => {
    raw(root, "clone", "-q", origin, dir);
    for (const [key, value] of [["user.name", "Test"], ["user.email", "test@example.com"], ["commit.gpgsign", "false"], ["core.autocrlf", "false"]]) {
      raw(dir, "config", key, value);
    }
  };
  raw(root, "init", "-q", "--bare", "-b", "main", origin);
  clone(work);
  raw(work, "switch", "-q", "-C", "main");
  fs.writeFileSync(path.join(work, "README.md"), "blog\n");
  raw(work, "add", ".");
  raw(work, "commit", "-q", "-m", "init");
  raw(work, "push", "-q", "origin", "main");
  clone(server);
  fs.mkdirSync(path.join(work, "content/posts"), { recursive: true });
  fs.writeFileSync(path.join(work, REL), DRAFT);

  const gitCalls = [];
  const ghCalls = [];
  const logs = [];
  const questions = [];
  const runGit = createRunner("git", work);
  let clock = 0;
  let checkIndex = 0;

  const env = {
    work, origin, server, gitCalls, ghCalls, questions,
    output: () => logs.join("\n"),
    elapsed: () => clock,
    read: () => fs.readFileSync(path.join(work, REL), "utf8"),
    branch: () => raw(work, "rev-parse", "--abbrev-ref", "HEAD"),
    remoteMain: () => raw(origin, "rev-parse", "main"),
    pushes: () => gitCalls.filter(([name]) => name === "push"),
    merges: () => ghCalls.filter(([a, b]) => a === "pr" && b === "merge"),
    run: () => publishPost({
      cwd: work,
      log: (line) => logs.push(line),
      ask: async (question) => { questions.push(question); return answers[questions.length - 1]; },
      sleep: async (ms) => { clock += ms; },
      now: () => clock,
      git: (args, options) => { gitCalls.push(args); return runGit(args, options); },
      gh: (args) => {
        ghCalls.push(args);
        const name = args.slice(0, 2).join(" ");
        if (overrides[name]) return overrides[name](env);
        if (name === "auth status") return ok();
        if (name === "pr create") return ok(`${PR_URL}\n`);
        if (name === "pr checks") return checkResults[Math.min(checkIndex++, checkResults.length - 1)];
        if (name === "pr merge") return mergeOnServer(env);
        return fail(`예상하지 못한 gh 호출: ${args.join(" ")}`);
      },
    }),
  };
  return env;
}

function mergeOnServer({ server }) {
  raw(server, "fetch", "-q", "origin");
  raw(server, "merge", "-q", "--no-ff", "-m", "Merge pull request #7", `origin/${BRANCH}`);
  raw(server, "push", "-q", "origin", "main");
  return ok();
}

/** 파일, 브랜치, 원격이 처음 그대로이고 PR도 만들지 않았는지 본다. */
function assertUntouched(env) {
  assert.equal(env.read(), DRAFT);
  assert.equal(env.branch(), "main");
  assert.equal(raw(env.work, "branch", "--list", BRANCH), "");
  assert.deepEqual(env.pushes(), []);
  assert.deepEqual(env.ghCalls.filter(([a]) => a === "pr"), []);
}

test("undraft: frontmatter 의 draft 줄만 바꾸고 CRLF와 본문을 유지한다", () => {
  assert.equal(undraft(DRAFT), DRAFT.replace("draft: true", "draft: false"));
  const crlf = DRAFT.replaceAll("\n", "\r\n");
  assert.equal(undraft(crlf), crlf.replace("draft: true", "draft: false"));
  assert.equal(undraft("---\ntitle: a\n---\n\ndraft: true\n"), "---\ntitle: a\n---\n\ndraft: true\n");
});

test("성공: 검사가 늦게 등록돼도 기다렸다가 머지하고 main 으로 돌아온다", async (t) => {
  const env = setup(t, { checkResults: [NO_CHECKS, NO_CHECKS, checks("pending"), checks("pass")] });
  fs.writeFileSync(path.join(env.work, "README.md"), "수정 중\n");
  fs.writeFileSync(path.join(env.work, "그림.png"), "image");

  assert.deepEqual(await env.run(), { status: "published", prUrl: PR_URL }, env.output());

  assert.equal(env.branch(), "main");
  assert.equal(raw(env.work, "rev-parse", "main"), env.remoteMain());
  assert.equal(env.read(), DRAFT.replace("draft: true", "draft: false"));
  // 글 하나만 커밋하고, 다른 변경은 목록만 보여 준 채 작업 폴더에 남긴다.
  assert.equal(raw(env.origin, "show", "--format=%s", "--name-only", BRANCH), `docs: 새 글: 제목 글 추가\n\n${REL}`);
  assert.match(env.output(), /README\.md/);
  assert.match(env.output(), /그림\.png/);
  assert.equal(fs.readFileSync(path.join(env.work, "README.md"), "utf8"), "수정 중\n");
  assert.ok(fs.existsSync(path.join(env.work, "그림.png")));

  assert.match(env.questions[1], /PR 생성 → 검사 통과 → main 머지 → 배포/);
  assert.deepEqual(env.pushes(), [["push", "-u", "origin", BRANCH]], "main 에 직접 push 하지 않는다");
  assert.equal(env.merges().length, 1);
  assert.ok(env.merges()[0].includes("--merge"));
  assert.ok(!env.merges()[0].includes("--admin"));
  const create = env.ghCalls.find(([a, b]) => a === "pr" && b === "create");
  const body = create[create.indexOf("--body") + 1];
  for (const heading of ["변경 전", "변경 후", "머지하면 바뀌는 것"]) assert.match(body, new RegExp(`## ${heading}`));
});

test("pull.rebase=true 이고 커밋하지 않은 수정이 있어도 머지 후 main 을 갱신한다", async (t) => {
  const env = setup(t);
  raw(env.work, "config", "pull.rebase", "true");
  fs.writeFileSync(path.join(env.work, "README.md"), "수정 중\n");

  assert.deepEqual(await env.run(), { status: "published", prUrl: PR_URL }, env.output());

  assert.equal(env.branch(), "main");
  assert.equal(raw(env.work, "rev-parse", "main"), env.remoteMain());
  assert.equal(fs.readFileSync(path.join(env.work, "README.md"), "utf8"), "수정 중\n");
});

for (const bucket of ["fail", "cancel"]) {
  test(`검사 실패(${bucket}): 머지하지 않고 PR 주소와 상태를 알린다`, async (t) => {
    const env = setup(t, { checkResults: [checks("pending"), checks(bucket)] });
    const before = env.remoteMain();
    assert.deepEqual(await env.run(), { status: "failed", prUrl: PR_URL });
    assert.deepEqual(env.merges(), []);
    assert.equal(env.remoteMain(), before);
    assert.deepEqual(env.pushes(), [["push", "-u", "origin", BRANCH]], "main 에 직접 push 하지 않는다");
    assert.equal(env.branch(), BRANCH);
    assert.equal(env.read(), DRAFT.replace("draft: true", "draft: false"));
    for (const text of [PR_URL, "필수 검사 실패", `현재 브랜치: ${BRANCH}`, "다음에 할 일"]) assert.ok(env.output().includes(text), text);
  });
}

test("검사 시간 초과: 15분에서 멈추고 머지하지 않는다", async (t) => {
  const env = setup(t, { checkResults: [NO_CHECKS, checks("pending")] });
  assert.equal((await env.run()).status, "failed");
  assert.equal(env.elapsed(), 15 * 60 * 1000);
  // Ctrl+C 로 멈출 수 있으므로 이어 할 명령은 대기 전에 나온다.
  const beforeWaiting = env.output().split("  검사 등록을 기다리는 중")[0];
  assert.ok(beforeWaiting.includes(`gh pr merge ${PR_URL} --merge`), beforeWaiting);
  assert.deepEqual(env.merges(), []);
  assert.match(env.output(), /15분 안에/);
});

test("검사 상태를 계속 읽지 못하면 머지하지 않고 끝낸다", async (t) => {
  const env = setup(t, { checkResults: [fail("unknown flag: --json")] });
  assert.equal((await env.run()).status, "failed");
  assert.deepEqual(env.merges(), []);
  assert.match(env.output(), /unknown flag/);
});

test("gh 미로그인·미설치: 아무것도 바꾸지 않고 방법을 알린다", async (t) => {
  const loggedOut = setup(t, { gh: { "auth status": () => fail("You are not logged into any GitHub hosts.") } });
  assert.equal((await loggedOut.run()).status, "stopped");
  assertUntouched(loggedOut);
  assert.match(loggedOut.output(), /gh auth login/);

  const missing = setup(t, { gh: { "auth status": () => createRunner("no-such-gh-command", ".")([]) } });
  assert.equal((await missing.run()).status, "stopped");
  assertUntouched(missing);
  assert.match(missing.output(), /winget install/);
});

test("로컬 main 이 앞서면 reset 하지 않고 이유와 명령을 알린다", async (t) => {
  const env = setup(t);
  raw(env.work, "commit", "-q", "--allow-empty", "-m", "로컬 커밋");
  const before = raw(env.work, "rev-parse", "main");
  assert.equal((await env.run()).status, "stopped");
  assertUntouched(env);
  assert.equal(raw(env.work, "rev-parse", "main"), before);
  assert.match(env.output(), /로컬 커밋/);
  assert.match(env.output(), /git reset --keep origin\/main/);
});

test("로컬 main 이 뒤처지면 pull 명령을 알리고 끝낸다", async (t) => {
  const env = setup(t);
  raw(env.server, "commit", "-q", "--allow-empty", "-m", "원격 커밋");
  raw(env.server, "push", "-q", "origin", "main");
  assert.equal((await env.run()).status, "stopped");
  assertUntouched(env);
  assert.match(env.output(), /git pull --no-rebase --ff-only origin main/);
});

test("스테이징된 다른 파일이 있으면 끝낸다", async (t) => {
  const env = setup(t);
  fs.writeFileSync(path.join(env.work, "그림.png"), "image");
  raw(env.work, "add", "그림.png");
  assert.equal((await env.run()).status, "stopped");
  assertUntouched(env);
  assert.match(env.output(), /그림\.png/);
  assert.equal(raw(env.work, "diff", "--cached", "--name-only", "-z"), "그림.png\0");
});

test("같은 이름의 브랜치가 로컬이나 원격에 있으면 만들기 전에 끝낸다", async (t) => {
  const local = setup(t);
  raw(local.work, "branch", BRANCH);
  assert.equal((await local.run()).status, "stopped");
  assert.match(local.output(), /로컬에 'post\/my_post'/);
  assert.equal(local.read(), DRAFT);
  assert.equal(local.branch(), "main");

  const remote = setup(t);
  raw(remote.server, "push", "-q", "origin", `main:refs/heads/${BRANCH}`);
  assert.equal((await remote.run()).status, "stopped");
  assert.match(remote.output(), /원격에 'post\/my_post'/);
  assertUntouched(remote);
});

test("y 가 아니면 아무것도 바꾸지 않는다", async (t) => {
  const env = setup(t, { answers: ["1", ""] });
  assert.equal((await env.run()).status, "cancelled");
  assertUntouched(env);
});

test("요약이 TODO 인 글은 발행하지 않는다", async (t) => {
  const env = setup(t);
  fs.writeFileSync(path.join(env.work, REL), DRAFT.replace('"요약"', '"TODO: 요약"'));
  assert.equal((await env.run()).status, "stopped");
  assert.match(env.output(), /TODO/);
  assert.deepEqual(env.ghCalls, []);
});

test("PR 생성이 실패하면 글을 브랜치에 남기고 이어 할 일을 알린다", async (t) => {
  const env = setup(t, { gh: { "pr create": () => fail("network error") } });
  assert.equal((await env.run()).status, "failed");
  assert.equal(raw(env.origin, "show", `${BRANCH}:${REL}`), undraft(DRAFT).trim());
  assert.deepEqual(env.merges(), []);
  assert.match(env.output(), /gh pr create --base main/);
});

test("머지가 거부되면 main 은 그대로이고, 응답만 끊긴 머지는 끝까지 진행한다", async (t) => {
  const refused = setup(t, { gh: { "pr merge": () => fail("not mergeable"), "pr view": () => ok("OPEN\n") } });
  const before = refused.remoteMain();
  assert.equal((await refused.run()).status, "failed");
  assert.equal(refused.remoteMain(), before);
  assert.match(refused.output(), /not mergeable/);

  const lost = setup(t, { gh: { "pr merge": (env) => { mergeOnServer(env); return fail("connection reset"); }, "pr view": () => ok("MERGED\n") } });
  assert.equal((await lost.run()).status, "published");
  assert.equal(lost.branch(), "main");
});
