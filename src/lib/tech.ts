/** 프로젝트 카드 강조색이 지정되지 않았을 때 */
export const TECH_COLOR_FALLBACK = "var(--accent-brand)";

/** 색상을 투명 배경과 섞어 옅은 틴트를 만든다 */
export function tintColor(color: string, percent: number): string {
  return `color-mix(in oklab, ${color} ${percent}%, transparent)`;
}
