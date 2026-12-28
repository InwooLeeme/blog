"use client";

import { formatPostDate } from "@/lib/post-display";
import { useLocale, useT } from "./LocaleProvider";

/** 서버 컴포넌트 안에서 현재 언어의 날짜를 렌더링하는 클라이언트 리프 */
export default function PostDate({ date }: { date: string }) {
  const { locale } = useLocale();
  return <>{formatPostDate(date, locale)}</>;
}

/** 시리즈 카드의 "최근 업데이트 {date}" */
export function UpdatedDate({ date }: { date: string }) {
  const { locale } = useLocale();
  const t = useT();
  return <>{t("series.updated", { date: formatPostDate(date, locale) })}</>;
}
