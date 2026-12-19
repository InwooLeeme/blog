import assert from "node:assert/strict";
import test from "node:test";
import { messages } from "./i18n.ts";
import { footerLinks, navLinks, resolveNavLabel } from "./site.ts";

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

test("header keeps only primary destinations; playground lives in the footer", () => {
  assert.deepEqual(navLinks.map((link) => link.href), ["/blog", "/notes", "/about"]);
  assert.ok(footerLinks.some((link) => link.href === "/playground"));
});
