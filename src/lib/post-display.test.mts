import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import {
  getEpisodeLabel,
  getPostCoverFit,
  getPostKind,
} from "./post-display.ts";
import type { PostMeta } from "./posts.ts";

function makeMeta(overrides: Partial<PostMeta> = {}): PostMeta {
  return {
    title: "테스트 글",
    date: "2026-09-07",
    ...overrides,
  };
}

test("getPostCoverFit: honors an explicit coverFit", () => {
  assert.equal(getPostCoverFit(makeMeta({ coverFit: "contain" })), "contain");
  assert.equal(
    getPostCoverFit(
      makeMeta({ cover: "/Atcoder_Thumbnail.png", coverFit: "cover" }),
    ),
    "cover",
  );
});

test("getPostCoverFit: treats the shared AtCoder logo as contain", () => {
  assert.equal(
    getPostCoverFit(makeMeta({ cover: "/Atcoder_Thumbnail.png" })),
    "contain",
  );
});

test("getPostCoverFit: defaults ordinary covers to cover", () => {
  assert.equal(getPostCoverFit(makeMeta({ cover: "/photo.png" })), "cover");
  assert.equal(getPostCoverFit(makeMeta()), "cover");
});

test("getEpisodeLabel strips the series prefix", () => {
  const shared = makeMeta({
    cover: "/Atcoder_Thumbnail.png",
    tags: ["AtCoder"],
    series: "AtCoder Weekday Contest",
  });
  assert.equal(getEpisodeLabel({ ...shared, title: "AtCoder Weekday Contest 001" }), "001");
});

test("getPostKind: 종류가 없는 글은 아티클, 있으면 그대로", () => {
  assert.equal(getPostKind({}), "article");
  assert.equal(getPostKind({ kind: "solve-log" }), "solve-log");
  assert.equal(getPostKind({ kind: "article" }), "article");
});

test("formatPostDate: UTC보다 느린 시간대에서도 날짜가 밀리지 않는다", () => {
  // 포맷터는 모듈 로드 시점에 만들어지므로, TZ를 바꾼 별도 프로세스에서 불러온다.
  const script = `
    process.env.TZ = "America/Los_Angeles";
    const { formatPostDate } = await import(${JSON.stringify(new URL("./post-display.ts", import.meta.url).href)});
    console.log(JSON.stringify([new Intl.DateTimeFormat().resolvedOptions().timeZone, formatPostDate("2026-12-22")]));
  `;
  const output = execFileSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8" });
  assert.deepEqual(JSON.parse(output), ["America/Los_Angeles", "2026년 12월 22일"]);
});
