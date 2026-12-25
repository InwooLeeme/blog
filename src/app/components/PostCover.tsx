import type { CSSProperties } from "react";
import Image from "next/image";
import type { PostItem } from "@/lib/posts";
import { getCoverHue, renderCoverSvg } from "@/lib/post-cover";
import { hasOwnCover } from "@/lib/post-display";
import { cn } from "@/lib/utils";

/** 글의 표지. 고유한 그림이 없으면 slug로 그린 별자리를 보여 준다. */
export default function PostCover({
  post: { slug, meta },
  sizes,
  label = false,
  className,
}: {
  post: PostItem;
  sizes: string;
  label?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("post-cover", className)} style={{ "--cover-hue": getCoverHue(meta) } as CSSProperties}>
      {hasOwnCover(meta) ? (
        <Image src={meta.cover!} alt="" fill sizes={sizes} className="object-cover" />
      ) : (
        <>
          <div className="h-full" dangerouslySetInnerHTML={{ __html: renderCoverSvg(slug) }} />
          {label && meta.series ? <span className="post-cover__label">{meta.series}</span> : null}
        </>
      )}
    </div>
  );
}
