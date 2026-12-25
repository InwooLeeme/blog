"use client";

import { useEffect, useRef } from "react";
import type { SkyData } from "@/lib/living-sky";

/** 첫 화면을 다 그린 뒤에 밤하늘 캔버스를 켠다. 움직임을 줄인 사용자에게는 멈춘 SVG 성도만 보인다. */
export default function LivingSky({ data }: { data: SkyData }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const banner = canvas?.closest<HTMLElement>(".star-atlas");
    const svg = banner?.querySelector<SVGSVGElement>(".atlas-sky");
    if (!canvas || !banner || !svg) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let stop: (() => void) | undefined;
    let cancelled = false;
    const start = () =>
      import("@/lib/living-sky")
        .then(({ startLivingSky }) => {
          if (cancelled) return;
          stop = startLivingSky(canvas, svg, banner, data);
          banner.dataset.sky = "live";
        })
        .catch(() => { banner.dataset.sky = "still"; });
    const idle = () => { if (!cancelled) (window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 200)))(start, { timeout: 1500 }); };
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", idle);
      stop?.();
      delete banner.dataset.sky;
    };
  }, [data]);

  return <canvas ref={ref} aria-hidden="true" className="living-sky" />;
}
