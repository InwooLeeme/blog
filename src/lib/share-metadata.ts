import type { Metadata } from "next";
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
  return {
    openGraph: { type, siteName: siteConfig.name, locale: "ko_KR", title, description, url, images: "/opengraph-image" },
    twitter: { card: "summary_large_image", title, description },
  };
}
