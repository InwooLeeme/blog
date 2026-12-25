import assert from "node:assert/strict";
import test from "node:test";
import { parseReadPosts } from "./read-posts.ts";

test("읽은 글 기록이 깨져 있어도 빈 목록으로 읽는다", () => {
  assert.deepEqual(parseReadPosts(null), []);
  assert.deepEqual(parseReadPosts("{"), []);
  assert.deepEqual(parseReadPosts('{"a":1}'), []);
  assert.deepEqual(parseReadPosts('["a",1,null,"b"]'), ["a", "b"]);
});
