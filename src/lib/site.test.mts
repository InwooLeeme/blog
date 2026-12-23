import assert from "node:assert/strict";
import test from "node:test";
import { messages } from "./i18n.ts";
import { footerLinks, navLinks, resolveNavLabel, siteConfig } from "./site.ts";

test("resolveNavLabel localizes the About navigation item", () => {
  const profile = navLinks.find((link) => link.href === "/about");
  assert.ok(profile);
  assert.equal(
    resolveNavLabel(profile, (id) => messages.ko[id]),
    "소개",
  );
});

test("resolveNavLabel falls back to the static label", () => {
  assert.equal(
    resolveNavLabel({ href: "/custom", label: "Custom" }, () => "번역"),
    "Custom",
  );
});

test("header keeps only primary destinations; problem index and playground live in the footer", () => {
  assert.deepEqual(navLinks.map((link) => link.href), ["/blog", "/notes", "/about"]);
  assert.ok(footerLinks.some((link) => link.href === "/playground"));
  assert.ok(footerLinks.some((link) => link.href === "/problems"));
});

test("giscus category name and categoryId point to the same category", () => {
  const categoryIds: Record<string, string> = {
    Announcements: "DIC_kwDOPvLsdc4CvZeK",
    General: "DIC_kwDOPvLsdc4CvZeL",
    Ideas: "DIC_kwDOPvLsdc4CvZeN",
    Polls: "DIC_kwDOPvLsdc4CvZeP",
    "Q&A": "DIC_kwDOPvLsdc4CvZeM",
    "Show and tell": "DIC_kwDOPvLsdc4CvZeO",
  };
  const { category, categoryId } = siteConfig.giscus;
  assert.equal(categoryId, categoryIds[category]);
});
