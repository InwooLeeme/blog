import { ViewTransition, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import type { PostItem } from "@/lib/posts";
import { getCoverHue, renderCoverSvg } from "@/lib/post-cover";
import { hasOwnCover } from "@/lib/post-display";
import { cn } from "@/lib/utils";

/** 글의 표지. 고유한 그림이 없으면 slug로 그린 별자리를 보여 준다. 목록과 글 상단의 같은 표지는 화면을 옮길 때 이어진다. */
export default function PostCover({
  post: { slug, meta },
  sizes,
  label = false,
  hero = false,
  className,
  children,
}: {
  post: PostItem;
  sizes: string;
  label?: boolean;
  /** 글 상단에 넓게 까는 표지 */
  hero?: boolean;
  className?: string;
  /** 고유한 그림을 다른 방식으로 보여 줄 때 */
  children?: ReactNode;
}) {
  return (
    <ViewTransition name={`cover-${slug}`} share="cover-morph" default="none">
      <div className={cn("post-cover", className)} style={{ "--cover-hue": getCoverHue(meta) } as CSSProperties}>
        {hasOwnCover(meta) ? (
          children ?? <Image src={meta.cover!} alt="" fill sizes={sizes} className="object-cover" />
        ) : (
          <>
            <div className="h-full" dangerouslySetInnerHTML={{ __html: renderCoverSvg(slug, hero ? 120 : undefined) }} />
            {label && meta.series ? <span className="post-cover__label">{meta.series}</span> : null}
          </>
        )}
      </div>
    </ViewTransition>
  );
}
