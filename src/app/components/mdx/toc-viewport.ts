// Tailwind's lg breakpoint, shared by the desktop and mobile TOC effects.
// 1024px부터 본문 옆에 목차를 고정한다(그보다 좁으면 떠 있는 목차 버튼).
export const DESKTOP_TOC_QUERY = "(min-width: 64rem)";

export function subscribeTocViewport(
  media: Pick<MediaQueryList, "matches" | "addEventListener" | "removeEventListener">,
  desktop: boolean,
  activate: () => () => void,
) {
  let cleanup: (() => void) | undefined;
  const sync = () => {
    if (media.matches === desktop) {
      cleanup ??= activate();
    } else {
      cleanup?.();
      cleanup = undefined;
    }
  };
  sync();
  media.addEventListener("change", sync);
  return () => {
    media.removeEventListener("change", sync);
    cleanup?.();
  };
}
