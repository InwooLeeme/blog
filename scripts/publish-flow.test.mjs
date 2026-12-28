import assert from "node:assert/strict";
import { execFileSync, execSync } from "node:child_process";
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

/** 안내에 나온 명령 줄. */
const commandLines = (text) => text.split("\n").filter((line) => /^  (git|gh|winget) /.test(line)).map((line) => line.trim());

/** 안내한 명령을 적힌 순서대로, 줄 그대로 셸에서 실행한다. gh 는 머지만 흉내 낸다. */
function follow(env, text) {
  for (const line of commandLines(text)) {
    if (line.startsWith("gh pr merge ")) mergeOnServer(env);
    else if (line.startsWith("git ")) execSync(line, { cwd: env.work, stdio: "pipe" });
  }
}

/** 명령이 들어간 줄에는 명령만 있어야 한다. */
function assertCopyable(text) {
  // "gh pr 실패: …" 는 실패한 명령을 알리는 보고 줄이라 안내가 아니다.
  const mentions = text.split("\n").filter((l) => /(^|[\s:])(git|gh|winget) [a-z-]+/.test(l) && !/(git|gh) [a-z -]+ 실패: /.test(l));
  for (const line of mentions) {
    assert.match(line, /^  (git|gh|winget) /, line);
    assert.doesNotMatch(line.replace(/"[^"]*"/g, '""'), /[()<>가-힣]/, line);
  }
}

/** 다시 실행한 것처럼 새 출력만 돌려준다. */
async function rerun(env) {
  const before = env.output().length;
  const result = await env.run();
  return { result, text: env.output().slice(before) };
}

test("post 브랜치에서 다시 실행하면 이어 갈 명령을 안내하고, 따르면 글이 남는다", async (t) => {
  const env = setup(t, { checkResults: [checks("fail")] });
  assert.equal((await env.run()).status, "failed");
  const fixed = env.read() + "\n고친 문장\n";
  fs.writeFileSync(path.join(env.work, REL), fixed);

  const { result, text } = await rerun(env);
  assert.equal(result.status, "stopped");
  assert.match(text, /이 브랜치에 있습니다/);
  assert.equal(env.branch(), BRANCH);
  assert.equal(env.read(), fixed);
  assertCopyable(text);
  const order = ["gh pr list", "git add", "git commit", "git push", "gh pr create", "gh pr checks", "gh pr merge", "git switch main", "git pull"];
  assert.equal(commandLines(text).length, order.length, text);
  commandLines(text).forEach((line, i) => assert.ok(line.startsWith(order[i]), line));

  follow(env, text);
  assert.equal(env.branch(), "main");
  assert.equal(env.read(), fixed);
  assert.equal(raw(env.work, "rev-parse", "main"), env.remoteMain());
});

test("main 에 초안이 없고 발행하던 post 브랜치가 있으면 알려 주고, 옮기면 글이 있다", async (t) => {
  const env = setup(t, { checkResults: [checks("fail")] });
  await env.run();
  raw(env.work, "switch", "-q", "main");

  const { result, text } = await rerun(env);
  assert.equal(result.status, "stopped");
  assert.match(text, /브랜치에 있을 수 있습니다/);
  assertCopyable(text);
  assert.deepEqual(commandLines(text), [`git switch ${BRANCH}`]);
  follow(env, text);
  assert.equal(env.read(), undraft(DRAFT));
});

test("main 에 초안이 없고 로컬 main 이 앞서면 백업 안내를 보여 주고, 따르면 글이 남는다", async (t) => {
  const env = setup(t);
  // 예전 명령이 draft:false 커밋만 남기고 push 에 실패한 상태
  fs.writeFileSync(path.join(env.work, REL), undraft(DRAFT));
  raw(env.work, "add", REL);
  raw(env.work, "commit", "-q", "-m", "post : 새 글");

  const { result, text } = await rerun(env);
  assert.equal(result.status, "stopped");
  assert.match(text, /origin\/main 에 없는 커밋이 1개/);
  assertCopyable(text);
  follow(env, text);
  assert.equal(raw(env.work, "rev-parse", "main"), env.remoteMain());
  assert.equal(env.read(), undraft(DRAFT));
});

test("앞선 main 의 파일에 커밋하지 않은 수정이 있으면 먼저 커밋하게 안내하고, 따르면 수정이 남는다", async (t) => {
  const env = setup(t);
  fs.writeFileSync(path.join(env.work, REL), undraft(DRAFT));
  raw(env.work, "add", REL);
  raw(env.work, "rm", "-q", "README.md");
  raw(env.work, "commit", "-q", "-m", "로컬 커밋");
  const edited = undraft(DRAFT) + "\n커밋하지 않은 문장\n";
  fs.writeFileSync(path.join(env.work, REL), edited);
  fs.writeFileSync(path.join(env.work, "README.md"), "다시 만든 파일\n");
  // 다른 초안이 있어야 발행 흐름의 '앞선 경우' 안내까지 간다.
  fs.writeFileSync(path.join(env.work, "content/posts/other.mdx"), DRAFT);
  assert.throws(() => raw(env.work, "reset", "--keep", "origin/main"));

  const { result, text } = await rerun(env);
  assert.equal(result.status, "stopped");
  assertCopyable(text);
  assert.doesNotMatch(text, /--hard|stash/);
  follow(env, text);
  assert.equal(raw(env.work, "rev-parse", "main"), env.remoteMain());
  assert.equal(env.read(), edited);
  const backup = raw(env.work, "branch", "--list", "backup/*", "--format=%(refname:short)");
  assert.equal(raw(env.work, "show", `${backup}:README.md`), "다시 만든 파일");
});

test("원격에 브랜치가 남아 있으면 PR 확인 뒤에만 지우게 안내하고 직접 지우지 않는다", async (t) => {
  const env = setup(t);
  raw(env.server, "push", "-q", "origin", `main:refs/heads/${BRANCH}`);
  await env.run();
  const text = env.output();
  assertCopyable(text);
  assert.match(text, /머지된 것을 확인한 경우에만/);
  assert.match(text, /열려 있으면/);
  assert.ok(text.indexOf(`gh pr list --state all --head ${BRANCH}`) < text.indexOf(`git push origin --delete ${BRANCH}`));
  assert.deepEqual(env.pushes(), []);
  assert.notEqual(raw(env.origin, "branch", "--list", BRANCH), "");
});

test("안내하는 명령 줄에는 설명이 붙지 않는다", async (t) => {
  const scenarios = [
    [{ gh: { "auth status": () => fail("not logged in") } }],
    [{ gh: { "auth status": () => createRunner("no-such-gh-command", ".")([]) } }],
    [{ gh: { "pr create": () => fail("network error") } }],
    [{ gh: { "pr merge": () => fail("not mergeable"), "pr view": () => ok("OPEN\n") } }],
    [{ checkResults: [checks("fail")] }],
    [{}, (env) => raw(env.work, "branch", BRANCH)],
    [{}, (env) => { fs.writeFileSync(path.join(env.work, "a.txt"), "a"); raw(env.work, "add", "a.txt"); }],
    [{}, (env) => raw(env.work, "remote", "set-url", "--push", "origin", path.join(env.work, "없는 저장소"))],
    [{}, (env) => raw(env.work, "config", "user.name", "")],
    [{}, (env) => raw(env.work, "switch", "-q", "-c", "feature")],
  ];
  for (const [options, prepare] of scenarios) {
    const env = setup(t, options);
    prepare?.(env);
    assert.notEqual((await env.run()).status, "published", env.output());
    assert.ok(commandLines(env.output()).length > 0, env.output());
    assertCopyable(env.output());
  }
});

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
