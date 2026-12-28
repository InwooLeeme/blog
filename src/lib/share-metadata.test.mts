import assert from "node:assert/strict";
import test from "node:test";
import { shareMetadata } from "./share-metadata.ts";
import { siteConfig } from "./site.ts";

test("shareMetadata: layout 값을 대체해도 siteName·locale·type·이미지가 남는다", () => {
  const { openGraph, twitter } = shareMetadata({ title: "시리즈", description: "설명", url: "/blog/series" });
  assert.deepEqual(openGraph, {
    type: "website",
    siteName: siteConfig.name,
    locale: "ko_KR",
    title: "시리즈",
    description: "설명",
    url: "/blog/series",
    images: { url: "/opengraph-image", width: 1200, height: 630, type: "image/png", alt: siteConfig.name },
  });
  assert.deepEqual(twitter, { card: "summary_large_image", title: "시리즈", description: "설명" });
});
