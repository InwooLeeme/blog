/**
 * 포스트 메타를 화면 표시용으로 가공하는 헬퍼.
 * - 글 목록·글 페이지·관련 글 컴포넌트가 공유
 * - fs를 import하지 않아 클라이언트/서버 어디서든 사용 가능
 */
import type { CoverFit, PostKind, PostMeta } from "./posts";

const DATE_FORMATTER = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

/** 시리즈 소속과 독립적인 콘텐츠 분류. 종류가 없는 기존 글은 아티클로 다룬다. */
export function getPostKind(meta: Pick<PostMeta, "kind">): PostKind {
  return meta.kind ?? "article";
}

/** ISO 날짜 문자열을 표기용으로 포맷 — 예: "2026년 6월 4일" */
export function formatPostDate(date: string): string {
  return DATE_FORMATTER.format(new Date(date));
}

/** 여러 글이 공유해 카드에서 반복되는 플레이스홀더 커버 (예: 시리즈 공용 로고) */
const SHARED_PLACEHOLDER_COVERS = new Set(["/Atcoder_Thumbnail.png"]);

/** 글 상세 커버의 맞춤 방식. 공용 로고 이미지는 기본적으로 잘리지 않게 표시한다. */
export function getPostCoverFit(meta: PostMeta): CoverFit {
  if (meta.coverFit) return meta.coverFit;
  return meta.cover && SHARED_PLACEHOLDER_COVERS.has(meta.cover)
    ? "contain"
    : "cover";
}

/** 회차성 글의 컴팩트 라벨 — 제목에서 시리즈명 접두와 "[BOJ] " 접두를 제거한다.
 *  "Atcoder Weekday Contest 076" (series "AtCoder Weekday Contest") → "076"
 *  "[BOJ] 27958번 사격 연습"                                        → "27958번 사격 연습"
 *  결과가 비면 원제목으로 fallback. */
export function getEpisodeLabel(meta: PostMeta): string {
  let label = meta.title.trim();
  if (meta.series) {
    const lowered = label.toLowerCase();
    const seriesLower = meta.series.toLowerCase();
    if (lowered.startsWith(seriesLower)) {
      label = label.slice(meta.series.length).replace(/^[\s:·\-–—]+/, "").trim();
    }
  }
  label = label.replace(/^\[BOJ\]\s*/i, "").trim();
  return label || meta.title;
}

/** 시리즈 전체가 같은 그림을 쓰는 표지. 카드 목록에서는 글을 구분해 주지 못한다. */
const SERIES_COVERS = new Set([
  ...SHARED_PLACEHOLDER_COVERS,
  "https://inwooleeme.github.io/assets/projects/LeetCode_Sharing.png",
]);

/** 그 글만의 표지가 있는지. 여러 글이 함께 쓰는 그림은 세지 않는다. */
export function hasOwnCover(meta: Pick<PostMeta, "cover">): boolean {
  return Boolean(meta.cover) && !SERIES_COVERS.has(meta.cover!);
}
