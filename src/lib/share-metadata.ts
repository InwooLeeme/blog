import type { Metadata } from "next";
import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE } from "./og-cover.ts";
import { siteConfig } from "./site.ts";

/**
 * 공유 미리보기(og·twitter) 값. 페이지의 openGraph 는 layout 값을 통째로 대체하므로 siteName·locale·type·이미지까지 함께 넣는다.
 */
export function shareMetadata({
  title,
  description,
  url,
  type = "website",
}: {
  title: string;
  description?: string;
  url: string;
  type?: "website" | "article";
}): Pick<Metadata, "openGraph" | "twitter"> {
  // app/opengraph-image 가 layout 기본값으로 붙이던 크기·형식·설명을 그대로 적는다.
  const image = { url: "/opengraph-image", ...OG_IMAGE_SIZE, type: OG_IMAGE_CONTENT_TYPE, alt: siteConfig.name };
  return {
    openGraph: { type, siteName: siteConfig.name, locale: "ko_KR", title, description, url, images: image },
    twitter: { card: "summary_large_image", title, description },
  };
}
