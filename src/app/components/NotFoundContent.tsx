"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { renderLostSkySvg } from "@/lib/lost-sky";
import { useT } from "./LocaleProvider";

const LOST_SKY = { __html: renderLostSkySvg() };

const KAOMOJIS = [
  "(^-^*)",
  "\\(o_o)/",
  "(;-;)",
  "\\(^Д^)/",
  "(≥o≤)",
  "(o^^)o",
  "(>_<)",
  "(˚Δ˚)b",
  "｡°(°.◜ᯅ◝°)°｡",
];

function pickRandom(exclude?: string): string {
  if (KAOMOJIS.length === 1) return KAOMOJIS[0];
  let next = KAOMOJIS[Math.floor(Math.random() * KAOMOJIS.length)];
  while (next === exclude) {
    next = KAOMOJIS[Math.floor(Math.random() * KAOMOJIS.length)];
  }
  return next;
}

export default function NotFoundContent() {
  const t = useT();
  const [emoji, setEmoji] = useState(KAOMOJIS[0]);

  // 마운트 후에만 랜덤 선택 — 하이드레이션 불일치 방지 목적의 의도적 동기 setState
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEmoji(pickRandom());
  }, []);

  const reroll = useCallback(() => {
    setEmoji((prev) => pickRandom(prev));
  }, []);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="post-cover lost-sky w-full max-w-xl">
        <div className="h-full" dangerouslySetInnerHTML={LOST_SKY} />
        {/* 보이는 이모지가 버튼 이름과 다르면 label-content-name-mismatch 가 되므로, 그림은 따로 그리고 버튼을 겹쳐 둔다. */}
        <button
          type="button"
          onClick={reroll}
          aria-label={t("notFound.emojiAria")}
          className="lost-face peer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        />
        <span
          aria-hidden="true"
          className="lost-face pointer-events-none flex select-none items-center justify-center font-mono transition-transform duration-200 peer-hover:scale-110 peer-active:scale-95"
        >
          {emoji}
        </span>
      </div>

      <h1 className="mt-8 text-2xl md:text-3xl font-bold tracking-tight">
        {t("notFound.title")}
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {t("notFound.desc")}
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">
            <Home className="h-4 w-4" />
            {t("notFound.home")}
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/blog">{t("blog.pageTitle")}</Link>
        </Button>
      </div>
    </div>
  );
}
