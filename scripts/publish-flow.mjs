// 발행 순서: 확인 → post/<slug> 브랜치 → PR → 필수 검사 → main 머지.
// git·gh 실행, 질문, 대기를 인자로 받아 테스트에서 실제 GitHub 없이 돌릴 수 있게 한다.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { hasSummaryTodo } from "./post-draft.mjs";

const CHECK_TIMEOUT_MS = 15 * 60 * 1000;
const CHECK_INTERVAL_MS = 15 * 1000;
const COMMAND_TIMEOUT_MS = 60 * 1000;
const MAX_CHECK_ERRORS = 5;

/** 셸을 거치지 않고 인자 배열로 실행한다. 실패해도 던지지 않고 결과를 돌려준다. */
export function createRunner(command, cwd) {
  return (args, { timeout } = {}) => {
    const result = spawnSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout,
      windowsHide: true,
    });
    return {
      status: result.status ?? 1,
      stdout: result.stdout ?? "",
      stderr: result.stderr || result.error?.message || "",
      missing: result.error?.code === "ENOENT",
    };
  };
}

// frontmatter 의 한 줄짜리 `key: ...` 값을 읽는다(따옴표 제거).
function readField(text, key) {
  const m = text.match(new RegExp(`^${key}:\\s*(.*)$`, "m"));
  return m ? m[1].trim().replace(/^["']|["']$/g, "") : "";
}

function listDrafts(postsDir) {
  if (!fs.existsSync(postsDir)) return [];
  return fs
    .readdirSync(postsDir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => ({ file: f, full: path.join(postsDir, f), text: fs.readFileSync(path.join(postsDir, f), "utf8") }))
    .filter((p) => readField(p.text, "draft") === "true");
}

/** frontmatter 의 draft 한 줄만 바꾼다. 줄바꿈(CRLF)과 본문은 그대로 둔다. */
export function undraft(text) {
  return text.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---/, (frontmatter) =>
    frontmatter.replace(/^draft:[ \t]*(["']?)true\1[ \t]*$/m, "draft: false"),
  );
}

// 안내하는 명령은 줄 전체를 복사해 PowerShell·cmd·bash 에서 실행할 수 있어야 한다. 설명은 다른 줄에 쓴다.
const quote = (value) => (/^[\w./-]+$/.test(value) ? value : `"${value}"`);
const RETURN_TO_MAIN = ["  git switch main", "  git pull --no-rebase --ff-only origin main"];

function prBody(title, rel) {
  return `## 변경 전

- \`${rel}\` 글이 초안(\`draft: true\`)이거나 저장소에 없어 블로그에 보이지 않습니다.

## 변경 후

- "${title}" 글을 \`draft: false\`로 발행합니다.
- 이 PR에는 글 파일 하나만 들어 있습니다.

## 머지하면 바뀌는 것

- Vercel이 \`main\`을 배포하고, 배포가 끝나면 글이 블로그 목록과 검색, sitemap에 나타납니다.
- 다른 글과 화면 코드는 바뀌지 않습니다.
`;
}

/**
 * 반환값의 status: "published" | "cancelled"(바꾼 것 없음) | "stopped"(바꾸기 전에 멈춤) | "failed"(중간에 멈춤)
 */
export async function publishPost({
  cwd,
  ask,
  git = createRunner("git", cwd),
  gh = createRunner("gh", cwd),
  log = console.log,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now = Date.now,
}) {
  const must = (run, name, args) => {
    const result = run(args);
    if (result.status !== 0) {
      throw new Error(`${name} ${args[0]} 실패: ${(result.stderr || result.stdout).trim()}`);
    }
    return result.stdout.trim();
  };
  const mustGit = (...args) => must(git, "git", args);
  const mustGh = (...args) => must(gh, "gh", args);
  const stop = (...lines) => {
    lines.forEach((line) => log(line));
    return { status: "stopped" };
  };
  // -z: 한글 파일 이름이 \353… 으로 바뀌지 않게 한다. --no-renames: 이름 변경도 한 항목에 경로 하나로 받는다.
  const list = (...args) => mustGit(...args).split("\0").filter(Boolean);
  const countMain = () => mustGit("rev-list", "--left-right", "--count", "main...origin/main").split(/\s+/).map(Number);

  /** 로컬 main 이 앞선 경우의 안내. 커밋을 백업 브랜치에 남기고 main 을 맞추는 명령이다. */
  const mainAheadLines = (ahead, behind) => {
    const backup = `backup/main-${mustGit("rev-parse", "--short", "main")}`;
    // reset --keep 은 main 과 origin/main 이 다른 파일에 커밋하지 않은 수정이 있으면 거부한다.
    const differs = new Set(list("diff", "--name-only", "--no-renames", "-z", "origin/main", "main"));
    const untracked = list("ls-files", "--others", "--exclude-standard", "-z").filter((file) => differs.has(file));
    const dirty = [
      ...new Set([...list("diff", "--name-only", "--no-renames", "-z", "HEAD"), ...untracked]),
    ].filter((file) => differs.has(file));
    // 백업 브랜치에 남는 글 가운데 origin/main 과 다른 것. 로컬 커밋의 글과, 위에서 함께 커밋하는 글이다.
    const changedPosts = (range, ...filter) =>
      list("diff", "--name-only", "--no-renames", ...filter, "-z", range, "--", "content/posts");
    const posts = [
      ...new Set([
        ...changedPosts("origin/main...main", "--diff-filter=AM"),
        ...dirty.filter((file) => file.startsWith("content/posts/") && fs.existsSync(path.join(cwd, file))),
      ]),
    ].filter((file) => differs.has(file));
    // 원격에서도 바뀐 글을 통째로 덮어쓰면 원격의 수정이 되돌려진다.
    const remote = new Set(changedPosts("main...origin/main"));
    const restorable = posts.filter((file) => !remote.has(file));
    const conflicting = posts.filter((file) => remote.has(file));
    return [
      `로컬 main 에 origin/main 에 없는 커밋이 ${ahead}개 있습니다${behind ? ` (뒤처진 커밋 ${behind}개)` : ""}. 아무것도 바꾸지 않았습니다.`,
      mustGit("log", "--oneline", "origin/main..main"),
      "커밋을 다른 브랜치에 남긴 뒤 main 을 맞추고 다시 실행하세요. 한 줄씩 실행하고, 실패하면 멈추세요.",
      ...(dirty.length > 0
        ? [
            "아래 파일에는 커밋하지 않은 수정도 있어 먼저 커밋해 백업 브랜치에 함께 남깁니다.",
            ...untracked.map((file) => `  git add -- "${file}"`),
            `  git commit -m "backup: 커밋하지 않은 수정 보관" -- ${dirty.map((file) => `"${file}"`).join(" ")}`,
          ]
        : []),
      `  git branch ${backup}`,
      "  git reset --keep origin/main",
      ...(restorable.length > 0
        ? [
            "백업한 글이 필요하면 아래 명령으로 가져온 뒤 draft: true 로 바꾸세요.",
            ...restorable.map((file) => `  git restore --source=${backup} -- "${file}"`),
          ]
        : []),
      ...(conflicting.length > 0
        ? [
            `아래 글은 원격에서도 바뀌었습니다. 내 수정은 ${backup} 브랜치에 있습니다.`,
            "통째로 가져오면 원격의 수정이 되돌려지니, 비교해서 필요한 내용만 직접 옮기세요. '-' 줄이 원격, '+' 줄이 내 것입니다.",
            ...conflicting.map((file) => `  git diff origin/main ${backup} -- "${file}"`),
          ]
        : []),
    ];
  };

  /** 커밋하기 전에 멈춘 post 브랜치. 글을 초안으로 되돌리고 빈 브랜치를 지우면 다시 발행할 수 있다. */
  const emptyBranchLines = (current, rel) => {
    const full = path.join(cwd, rel);
    const text = fs.existsSync(full) ? fs.readFileSync(full, "utf8") : "";
    const uncommitted = list("status", "--porcelain", "-z", "--", rel).length > 0;
    const undrafted = uncommitted && text !== "" && readField(text, "draft") !== "true";
    const staged = list("diff", "--cached", "--name-only", "-z", "--", rel).length > 0;
    return [
      `현재 브랜치는 '${current}' 이고 main 에 없는 커밋이 없습니다.`,
      ...(undrafted ? [`"${rel}" 은 지금 draft: false 입니다. 파일을 열어 draft: true 로 바꾼 뒤 아래를 실행하세요.`] : []),
      ...(staged ? ["스테이징한 것을 풉니다. 파일 내용은 그대로 남습니다.", `  git restore --staged -- "${rel}"`] : []),
      "main 으로 돌아가 빈 브랜치를 지운 뒤 npm run publish 를 다시 실행하세요.",
      "  git switch main",
      `  git branch -d ${quote(current)}`,
    ];
  };

  /** post/<slug> 브랜치에서 다시 실행한 경우의 안내. 글을 두고 main 으로 돌아가라고 하지 않는다. */
  const postBranchLines = (current) => {
    const branch = quote(current);
    const rel = `content/posts/${current.slice("post/".length)}.mdx`;
    if (mustGit("rev-list", "--count", `main..${current}`) === "0") return emptyBranchLines(current, rel);
    return [
      `현재 브랜치는 '${current}' 이고 발행하던 글은 이 브랜치에 있습니다. 아래 명령으로 이어 가세요.`,
      "PR 상태를 확인합니다. 이미 머지됐으면 마지막의 main 복귀 두 줄만 실행하세요.",
      `  gh pr list --state all --head ${branch}`,
      "PR이 머지 없이 닫혔으면 다시 엽니다. 열려 있으면 건너뜁니다.",
      `  gh pr reopen ${branch}`,
      "검사 실패 때문에 글을 고쳤다면 커밋합니다. 고치지 않았으면 이 두 줄은 건너뜁니다.",
      `  git add -- "${rel}"`,
      `  git commit -m "docs: 글 수정" -- "${rel}"`,
      `  git push -u origin ${branch}`,
      "PR이 없거나 다시 열리지 않을 때만 새로 만듭니다.",
      `  gh pr create --base main --head ${branch} --fill`,
      `  gh pr checks ${branch} --required --watch`,
      "검사가 통과한 것을 확인한 뒤 머지합니다.",
      `  gh pr merge ${branch} --merge`,
      ...RETURN_TO_MAIN,
    ];
  };

  /** main 에 초안이 없을 때. 발행하다 만 글이 어디 있는지 알려 준다. */
  const noDraftLines = () => {
    const message = "발행할 draft 글이 없습니다. (frontmatter 의 draft: true 인 글)";
    git(["fetch", "origin", "main"]); // 실패해도(오프라인) 마지막으로 받아 둔 origin/main 과 비교한다.
    const [ahead, behind] = countMain();
    if (ahead > 0) return [message, ...mainAheadLines(ahead, behind)];
    const branches = mustGit("for-each-ref", "--no-merged=origin/main", "--format=%(refname:short)", "refs/heads/post/")
      .split("\n")
      .filter(Boolean);
    if (branches.length === 0) return [message];
    return [
      message,
      "발행하던 글은 아래 브랜치에 있을 수 있습니다. 브랜치로 옮긴 뒤 npm run publish 를 실행하면 이어 가는 방법을 안내합니다.",
      ...branches.map((name) => `  git switch ${quote(name)}`),
    ];
  };

  let target, title, rel, branch;
  try {
    // 글 발행은 main 에서만 — 피처 브랜치에 글 커밋을 섞지 않도록 막는다.
    const current = mustGit("rev-parse", "--abbrev-ref", "HEAD");
    if (current.startsWith("post/")) return stop(...postBranchLines(current));
    if (current !== "main") {
      return stop(`현재 브랜치는 '${current}' 입니다. 발행은 main 에서 하세요.`, "  git switch main");
    }

    const drafts = listDrafts(path.join(cwd, "content", "posts"));
    if (drafts.length === 0) return stop(...noDraftLines());

    log("\n발행할 draft 글:");
    drafts.forEach((p, i) => log(`  ${i + 1}. ${readField(p.text, "title") || p.file}  (${p.file})`));
    target = drafts[Number(await ask("\n번호 선택: ")) - 1];
    if (!target) return stop("잘못된 선택입니다. 종료합니다.");
    if (hasSummaryTodo(target.text)) {
      return stop(`summary가 TODO 상태입니다. ${target.file}의 요약을 채운 뒤 다시 실행하세요.`);
    }
    if (undraft(target.text) === target.text) {
      return stop(`${target.file}의 frontmatter 에서 'draft: true' 줄을 찾지 못했습니다. 확인한 뒤 다시 실행하세요.`);
    }

    const slug = path.basename(target.file, ".mdx");
    title = readField(target.text, "title") || slug;
    rel = `content/posts/${target.file}`;
    branch = `post/${slug}`;
    if (git(["check-ref-format", "--branch", branch]).status !== 0) {
      return stop(
        `파일 이름 "${target.file}"에는 git 브랜치 이름에 쓸 수 없는 글자(공백 등)가 있습니다. 아무것도 바꾸지 않았습니다.`,
        "content/posts 의 파일 이름을 바꾼 뒤 다시 실행하세요. 공백은 _ 로 바꾸면 됩니다. 파일 이름은 글 주소가 됩니다.",
      );
    }

    const auth = gh(["auth", "status", "--hostname", "github.com"]);
    if (auth.missing) {
      return stop(
        "GitHub CLI(gh)를 찾지 못했습니다. 아무것도 바꾸지 않았습니다.",
        "GitHub CLI를 설치합니다. 다른 설치 방법은 https://cli.github.com 에 있습니다.",
        "  winget install --id GitHub.cli",
        "새 터미널을 열고 로그인합니다.",
        "  gh auth login",
      );
    }
    if (auth.status !== 0) {
      return stop(
        "GitHub CLI(gh) 로그인을 확인하지 못했습니다. 아무것도 바꾸지 않았습니다.",
        (auth.stderr || auth.stdout).trim(),
        "로그인합니다.",
        "  gh auth login",
      );
    }

    mustGit("fetch", "origin", "main");
    const [ahead, behind] = countMain();
    if (ahead > 0) return stop(...mainAheadLines(ahead, behind));
    if (behind > 0) {
      return stop(
        `로컬 main 이 origin/main 보다 커밋 ${behind}개 뒤처져 있습니다. 아무것도 바꾸지 않았습니다.`,
        "  git pull --no-rebase --ff-only origin main",
      );
    }

    const staged = list("diff", "--cached", "--name-only", "--no-renames", "-z").filter((file) => file !== rel);
    if (staged.length > 0) {
      return stop(
        "이미 스테이징된 다른 파일이 있습니다. 아무것도 바꾸지 않았습니다.",
        ...staged.map((file) => `  ${file}`),
        "스테이징을 풀고 다시 실행하세요. 파일 내용은 그대로 남습니다.",
        "  git restore --staged .",
      );
    }

    if (git(["show-ref", "--verify", "--quiet", `refs/heads/${branch}`]).status === 0) {
      return stop(
        `로컬에 '${branch}' 브랜치가 이미 있습니다. 아무것도 바꾸지 않았습니다.`,
        "내용을 확인합니다.",
        `  git log main..${quote(branch)}`,
        "필요 없으면 이름을 바꿔 보관합니다.",
        `  git branch -m ${quote(branch)} ${quote(`old/${branch}`)}`,
      );
    }
    if (mustGit("ls-remote", "--heads", "origin", `refs/heads/${branch}`)) {
      return stop(
        `원격에 '${branch}' 브랜치가 이미 있습니다. 아무것도 바꾸지 않았습니다.`,
        "먼저 이 브랜치의 PR 상태를 확인하세요.",
        `  gh pr list --state all --head ${quote(branch)}`,
        "PR이 머지 없이 닫혔으면 브랜치를 지우지 말고 다시 엽니다. 열려 있으면 건너뜁니다.",
        `  gh pr reopen ${quote(branch)}`,
        "PR이 열려 있으면 브랜치를 지우지 말고 그 PR을 이어 가세요. 검사가 통과한 것을 확인한 뒤 머지합니다.",
        `  gh pr checks ${quote(branch)} --required --watch`,
        `  gh pr merge ${quote(branch)} --merge`,
        "PR이 머지된 것을 확인한 경우에만 원격 브랜치를 지우고 다시 실행하세요.",
        `  git push origin --delete ${quote(branch)}`,
      );
    }

    const others = [
      ...new Set([
        ...list("diff", "--name-only", "--no-renames", "-z"),
        ...list("ls-files", "--others", "--exclude-standard", "-z"),
      ]),
    ].filter((file) => file !== rel);
    if (others.length > 0) {
      log("\n이번 발행에 넣지 않는 변경입니다. 글에 쓴 이미지가 있으면 취소하고 먼저 main 에 올리세요.");
      others.forEach((file) => log(`  ${file}`));
    }

    const answer = await ask(`\n"${title}" 발행할까요?\nPR 생성 → 검사 통과 → main 머지 → 배포까지 진행합니다. (y/n): `);
    if (answer.trim().toLowerCase() !== "y") {
      log("취소했습니다. 아무것도 바꾸지 않았습니다.");
      return { status: "cancelled" };
    }
    // 묻는 동안 편집기에서 저장한 내용을 예전 내용으로 덮어쓰지 않는다.
    if (fs.readFileSync(target.full, "utf8") !== target.text) {
      return stop(`확인하는 동안 ${target.file}이 바뀌었습니다. 아무것도 바꾸지 않았으니 다시 실행하세요.`);
    }
  } catch (error) {
    return stop(error.message, "발행 전에 멈췄습니다. 파일과 브랜치는 바꾸지 않았습니다.");
  }

  const finish = RETURN_TO_MAIN;
  let done = "바뀐 것이 없습니다.";
  let next = ["원인을 해결한 뒤 npm run publish 를 다시 실행하세요."];
  let prUrl;
  try {
    mustGit("switch", "-c", branch);
    done = `'${branch}' 브랜치를 만들었고 아직 커밋하지 않았습니다. 글은 작업 폴더에 그대로 있습니다.`;
    next = [
      "원인을 해결한 뒤 아래 순서로 되돌리고 npm run publish 를 다시 실행하세요.",
      "스테이징한 것을 풉니다. 스테이징된 것이 없으면 이 줄은 건너뜁니다.",
      `  git restore --staged -- "${rel}"`,
      `"${rel}" 의 draft 를 true 로 바꾼 뒤 아래를 실행하세요.`,
      "  git switch main",
      `  git branch -d ${quote(branch)}`,
    ];
    fs.writeFileSync(target.full, undraft(target.text), "utf8");
    mustGit("add", "--", rel);
    mustGit("commit", "-m", `docs: ${title} 글 추가`, "--", rel);
    const head = mustGit("rev-parse", "HEAD");
    done = `글을 '${branch}' 브랜치에 커밋했습니다. 원격에는 올리지 못했습니다.`;
    const createPr = `  gh pr create --base main --head ${quote(branch)} --fill`;
    const mergePr = (pr) => [
      `  gh pr checks ${pr} --required --watch`,
      "검사가 통과한 것을 확인한 뒤 머지합니다.",
      `  gh pr merge ${pr} --merge`,
      ...finish,
    ];
    next = ["원인을 해결한 뒤 이어서 실행하세요.", `  git push -u origin ${quote(branch)}`, createPr, ...mergePr(quote(branch))];

    mustGit("push", "-u", "origin", branch);
    done = `글을 '${branch}' 브랜치로 push 했습니다. PR 생성은 확인하지 못했습니다.`;
    next = ["PR이 없으면 만들고 이어서 실행하세요.", `  gh pr list --head ${quote(branch)}`, createPr, ...mergePr(quote(branch))];

    const created = mustGh(
      "pr", "create", "--base", "main", "--head", branch,
      "--title", `docs: ${title} 글 추가`, "--body", prBody(title, rel),
    );
    prUrl = created.match(/https:\/\/\S+\/pull\/\d+/)?.[0];
    if (!prUrl) throw new Error(`gh pr create 결과에서 PR 주소를 찾지 못했습니다: ${created}`);
    done = "PR을 만들었습니다. main 에는 머지하지 않았습니다.";
    next = [
      `PR에서 상태를 확인하세요. 글을 고쳐야 하면 '${branch}' 브랜치에서 고쳐 커밋하고 push 하면 검사가 다시 돕니다.`,
      ...mergePr(prUrl),
    ];

    log(`\nPR: ${prUrl}`);
    log("필수 검사를 기다립니다(최대 15분). 중간에 Ctrl+C 로 멈춰도 글과 PR은 남습니다.");
    // Ctrl+C 는 아래 catch 를 거치지 않으므로 이어 할 명령을 기다리기 전에 보여 준다.
    log(`멈추면 '${branch}' 브랜치에 남습니다. 이어서 할 명령:`);
    mergePr(prUrl).forEach((line) => log(line));
    await waitForChecks({ gh, prUrl, log, sleep, now });

    done = "검사는 통과했지만 머지를 확인하지 못했습니다.";
    next = ["PR이 머지됐는지 확인하고 이어서 실행하세요.", `  gh pr view ${prUrl}`, ...mergePr(prUrl)];
    const merge = gh(["pr", "merge", prUrl, "--merge", "--match-head-commit", head]);
    // 머지된 뒤 응답만 끊겼을 수 있으므로 실제 상태를 한 번 더 본다.
    if (merge.status !== 0 && gh(["pr", "view", prUrl, "--json", "state", "--jq", ".state"]).stdout.trim() !== "MERGED") {
      throw new Error(`gh pr merge 실패: ${(merge.stderr || merge.stdout).trim()}`);
    }

    done = "PR을 main 에 머지했습니다. 글은 발행됐고, 로컬 main 만 최신으로 맞추지 못했습니다.";
    next = ["원인을 해결한 뒤 실행하세요.", ...finish];
    mustGit("switch", "main");
    mustGit("pull", "--no-rebase", "--ff-only", "origin", "main");
  } catch (error) {
    const current = git(["rev-parse", "--abbrev-ref", "HEAD"]).stdout.trim() || "확인하지 못함";
    log(`\n발행을 끝내지 못했습니다: ${error.message}`);
    log(`진행 상태: ${done}`);
    if (prUrl) log(`PR: ${prUrl}`);
    log(`현재 브랜치: ${current}`);
    log("다음에 할 일:");
    next.forEach((line) => log(line));
    return { status: "failed", prUrl };
  }

  log(`\n머지 완료: ${title}\nVercel 배포가 끝나면 블로그에 글이 보입니다.`);
  return { status: "published", prUrl };
}

/** 필수 검사가 모두 통과하면 끝나고, 실패하거나 15분을 넘기면 던진다. */
async function waitForChecks({ gh, prUrl, log, sleep, now }) {
  const deadline = now() + CHECK_TIMEOUT_MS;
  let errors = 0;
  let shown = "";
  let state = "검사 등록을 기다리는 중";

  while (now() < deadline) {
    const result = gh(["pr", "checks", prUrl, "--required", "--json", "name,bucket,link"], {
      timeout: Math.max(1, Math.min(COMMAND_TIMEOUT_MS, deadline - now())),
    });
    const checks = parseChecks(result.stdout);
    if (checks) {
      errors = 0;
      const failed = checks.filter((check) => check.bucket === "fail" || check.bucket === "cancel");
      if (failed.length > 0) {
        throw new Error(`필수 검사 실패\n${failed.map((check) => `  ${check.name} (${check.bucket}) ${check.link ?? ""}`).join("\n")}`);
      }
      if (checks.length > 0 && checks.every((check) => check.bucket === "pass" || check.bucket === "skipping")) {
        log("필수 검사를 통과했습니다.");
        return;
      }
      if (checks.length > 0) state = `검사 진행 중: ${checks.map((check) => check.name).join(", ")}`;
    } else if (/no (required )?checks reported/i.test(result.stderr)) {
      // PR 직후에는 검사가 아직 등록되지 않아 gh 가 오류로 끝난다.
      errors = 0;
    } else if (++errors >= MAX_CHECK_ERRORS) {
      throw new Error(`검사 상태를 ${errors}번 연속 읽지 못했습니다: ${result.stderr.trim()}`);
    }
    if (state !== shown) log(`  ${state}`);
    shown = state;
    await sleep(Math.max(0, Math.min(CHECK_INTERVAL_MS, deadline - now())));
  }
  throw new Error(`15분 안에 필수 검사가 끝나지 않았습니다 (${state})`);
}

function parseChecks(stdout) {
  try {
    const checks = JSON.parse(stdout);
    return Array.isArray(checks) ? checks : null;
  } catch {
    return null;
  }
}
