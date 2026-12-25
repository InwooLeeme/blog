"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { getReadPosts, getServerReadPosts, subscribeReadPosts } from "@/lib/read-posts";
import Tr from "../Tr";

const useReadPosts = () => useSyncExternalStore(subscribeReadPosts, getReadPosts, getServerReadPosts);

/** 회차 옆의 "읽음" 표시 */
export function ReadMark({ slug }: { slug: string }) {
  if (!useReadPosts().includes(slug)) return null;
  return <span className="series-read"><Tr id="series.read" /></span>;
}

/**
 * 시리즈 상단의 읽은 회차 수. 별자리와 회차 목록의 움직임도 함께 맡는다.
 * 목록을 내리면 회차의 별이 차례로 켜지고, 회차에 마우스를 올리거나 읽은 회차는 별자리에서도 밝아진다.
 */
export default function SeriesReading({ slugs }: { slugs: string[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const read = useReadPosts();
  const count = slugs.filter((slug) => read.includes(slug)).length;

  useEffect(() => {
    const root = ref.current?.closest("[data-series-page]");
    slugs.forEach((slug, i) => {
      for (const element of root?.querySelectorAll(`[data-episode="${i}"]`) ?? []) element.classList.toggle("is-read", read.includes(slug));
    });
  }, [slugs, read]);

  useEffect(() => {
    const root = ref.current?.closest("[data-series-page]");
    if (!root) return;
    const rows = [...root.querySelectorAll<HTMLElement>("li[data-episode]")];
    const lighting = new IntersectionObserver(
      (entries) => {
        // 한꺼번에 보이는 회차는 위에서부터 하나씩 켠다
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, i) => {
            const row = entry.target as HTMLElement;
            row.style.setProperty("--wait", `${i * 110}ms`);
            row.classList.add("is-lit");
            lighting.unobserve(row);
          });
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    rows.forEach((row) => lighting.observe(row));

    const point = (event: Event) => {
      const episode = (event.target as Element | null)?.closest?.("li[data-episode]")?.getAttribute("data-episode");
      for (const star of root.querySelectorAll(".series-point")) star.classList.toggle("is-on", star.getAttribute("data-episode") === episode);
    };
    root.addEventListener("pointerover", point);
    root.addEventListener("pointerleave", point);
    root.addEventListener("focusin", point);
    return () => {
      lighting.disconnect();
      root.removeEventListener("pointerover", point);
      root.removeEventListener("pointerleave", point);
      root.removeEventListener("focusin", point);
    };
  }, []);

  return <span ref={ref}>{count ? <> · <Tr id="series.readCount" params={{ n: count }} /></> : null}</span>;
}
