"use client";

import { useEffect, useRef } from "react";
import { markPostRead } from "@/lib/read-posts";

/** 본문 끝에 두는 표식. 화면에 들어오면 이 글을 읽은 것으로 기록한다. */
export default function MarkRead({ slug }: { slug: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      markPostRead(slug);
      seen.disconnect();
    });
    if (ref.current) seen.observe(ref.current);
    return () => seen.disconnect();
  }, [slug]);
  return <span ref={ref} aria-hidden="true" className="block h-px" />;
}
