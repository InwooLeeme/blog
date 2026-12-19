"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { tintColor } from "@/lib/tech";

type SpotlightCardProps = {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
};

const GLOW_TINT = 18;

/**
 * 프로젝트 카드 — 마우스를 따라가는 은은한 빛과 hover 시 살짝 떠오르는 효과만 CSS로 준다.
 * 등장 애니메이션(framer-motion)은 소개 페이지의 메인 스레드 작업을 늘려서 뺐다.
 */
export default function SpotlightCard({ children, className, style }: SpotlightCardProps) {
  const handlePointerMove = React.useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }, []);

  return (
    <div
      className={cn(
        "group relative transition duration-200 ease-out hover:-translate-y-[3px] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
      style={style}
      onPointerMove={handlePointerMove}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:hidden"
        style={{
          background: `radial-gradient(220px circle at var(--mx, 50%) var(--my, 50%), ${tintColor("var(--proj-accent)", GLOW_TINT)}, transparent 65%)`,
        }}
      />
      {children}
    </div>
  );
}
