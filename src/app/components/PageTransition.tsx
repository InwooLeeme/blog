"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { nextTransitionState } from "./page-transition";

/**
 * 라우트 이동 시 새 페이지 콘텐츠를 fade + slide-up으로 등장시킨다.
 * pathname을 key로 주어 경로가 바뀔 때마다 리마운트 → 애니메이션 재생.
 * View Transitions API를 쓰지 않으므로 테마 리플과 충돌하지 않는다.
 *
 * 첫 진입에는 애니메이션을 걸지 않는다. 투명하게 시작하는 fade 안의 글은 브라우저가
 * fade가 끝난 뒤에야 "그려졌다"고 볼 때가 있어 LCP가 0.5초 늦게 잡히고,
 * 처음 들어온 화면은 굳이 등장 효과 없이 바로 보이는 편이 낫다.
 */
export default function PageTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [state, setState] = React.useState({ firstPath: pathname, navigated: false });
  const next = nextTransitionState(state, pathname);
  // 렌더 중 상태 조정(prop 변화에 따른 파생 상태) — 이동한 렌더에서 바로 애니메이션이 켜진다.
  if (next !== state) setState(next);

  return (
    <div
      key={pathname}
      className={
        next.navigated
          ? "animate-in fade-in slide-in-from-bottom-3 duration-500 ease-out motion-reduce:animate-none"
          : undefined
      }
    >
      {children}
    </div>
  );
}
