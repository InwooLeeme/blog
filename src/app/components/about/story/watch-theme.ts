/** 테마는 <html>의 class로 바뀐다. 반환값은 감시를 끝내는 함수. */
export function watchTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
