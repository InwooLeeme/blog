import assert from "node:assert/strict";
import test from "node:test";
import { en } from "./i18n.en.ts";
import { formatMessage, messages, splitEmphasis } from "./i18n.ts";

const byLocale = { ...messages, en };

const requiredKeys = [
  "nav.profile",
  "nav.notes",
  "nav.playground",
  "landing.featured",
  "landing.recent",
  "landing.categories",
  "landing.allPosts",
  "series.label",
] as const;

test("navigation, CTA, and series labels exist in both locales", () => {
  for (const locale of ["ko", "en"] as const) {
    const localeMessages = byLocale[locale] as Record<string, string>;
    for (const key of requiredKeys) {
      assert.ok(localeMessages[key], `${locale}.${key} is required`);
    }
  }
});

test("reading time uses locale-specific templates", () => {
  assert.equal(formatMessage(messages.ko["post.readingTime"], { n: 3 }), "3분");
  assert.equal(formatMessage(en["post.readingTime"], { n: 3 }), "3 min");
});

test("splitEmphasis: 강조 한 곳을 나눈다", () => {
  assert.deepEqual(splitEmphasis("앞 **강조** 뒤"), ["앞 ", "강조", " 뒤"]);
  assert.deepEqual(splitEmphasis("강조 없음"), ["강조 없음", "", ""]);
});
