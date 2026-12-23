import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("CI의 Lighthouse 매트릭스는 lighthouserc.json의 페이지를 모두 검사한다", () => {
  const { ci } = JSON.parse(read("../lighthouserc.json"));
  const workflow = read("../.github/workflows/ci.yml");
  const paths = [...workflow.matchAll(/\{ page: [\w-]+, path: (\S+) \}/g)].map((m) => m[1]);

  assert.deepEqual(paths, ci.collect.url.map((url) => new URL(url).pathname));
});
