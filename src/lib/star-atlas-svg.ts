import { ATLAS_HEIGHT, ATLAS_WIDTH, type AtlasStar, type StarAtlas } from "./star-atlas.ts";

/**
 * 성도를 SVG 문자열로 그린다.
 * JSX로 그리면 별·선·제목 수백 개가 브라우저에서 React hydration 대상이 되어 첫 화면이 늦어진다.
 * 문자열로 넣으면 React가 안쪽을 건드리지 않고, 링크와 호버는 순수 HTML·CSS라 그대로 동작한다.
 */

const LABEL_MAX = 30;

export function escapeXml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function shorten(title: string) {
  return title.length > LABEL_MAX ? `${title.slice(0, LABEL_MAX - 1)}…` : title;
}

/** 원 여러 개를 path 하나로 — 별마다 요소를 만들지 않아 HTML과 DOM을 작게 유지한다. */
export function circlesPath(points: Array<{ x: number; y: number; r: number }>) {
  return points
    .map(({ x, y, r }) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`)
    .join("");
}

const round = (n: number) => Math.round(n * 10) / 10;

/** 글 본문의 밝은 별과 같은 모양. circlesPath와 같은 방향으로 그려야 한 path에 합쳐도 가운데가 비지 않는다. */
export function starPath({ x, y, r }: { x: number; y: number; r: number }) {
  return Array.from({ length: 16 }, (_, i) => {
    const length = i % 2 ? r * 0.15 : i % 4 ? r * 0.48 : r;
    const angle = (i * Math.PI) / 8;
    return `${i ? "L" : "M"}${round(x - length * Math.sin(angle))} ${round(y - length * Math.cos(angle))}`;
  }).join("") + "Z";
}

function formatDot(date: string) {
  return date.slice(0, 10).replaceAll("-", ".");
}

/** 별 위에 마우스를 올리면 나오는 날짜·시리즈·제목. 오른쪽 별은 글자를 왼쪽으로 뻗는다. */
function label(star: AtlasStar) {
  const toLeft = star.x > ATLAS_WIDTH * 0.62;
  const x = star.x + (toLeft ? -12 : 12);
  const dy = star.y < 90 ? 24 : -30;
  const y = Math.max(22, Math.min(ATLAS_HEIGHT - 40, star.y + dy));
  const meta = `${formatDot(star.date)}${star.series ? ` · ${star.series}` : ""}`;
  return (
    `<text class="atlas-label" x="${x}" y="${y}" text-anchor="${toLeft ? "end" : "start"}">` +
    `<tspan class="atlas-label__date" x="${x}">${escapeXml(meta)}</tspan>` +
    `<tspan x="${x}" dy="19">${escapeXml(shorten(star.title))}</tspan></text>`
  );
}

export function renderStarAtlasSvg(atlas: StarAtlas): string {
  const { latest } = atlas;
  const bright = atlas.stars.filter((star) => star.bright);
  const dim = atlas.stars.filter((star) => !star.bright);
  const parts: string[] = [];

  parts.push(
    `<svg viewBox="0 0 ${ATLAS_WIDTH} ${ATLAS_HEIGHT}" preserveAspectRatio="xMaxYMid slice" class="atlas-sky" aria-hidden="true" focusable="false">`,
    `<defs><radialGradient id="atlas-glow"><stop offset="0" stop-color="var(--atlas-accent)" style="stop-opacity:var(--atlas-glow)"/><stop offset="1" stop-color="var(--atlas-accent)" stop-opacity="0"/></radialGradient></defs>`,
  );

  // 좌표 격자와 달 눈금
  const grid = [
    ...[0.25, 0.5, 0.75].map((f) => `M0 ${ATLAS_HEIGHT * f}H${ATLAS_WIDTH}`),
    ...atlas.ticks.map((tick) => `M${tick.x} 0V${ATLAS_HEIGHT - 30}`),
  ].join("");
  parts.push(`<path class="atlas-grid" d="${grid}"/>`);
  parts.push(
    `<g class="atlas-tick">${atlas.ticks
      .map((tick) => `<text x="${tick.x + 6}" y="${ATLAS_HEIGHT - 14}">${tick.label}</text>`)
      .join("")}</g>`,
  );

  // 배경 별 — 반짝이는 별만 따로 두고 나머지는 path 하나
  const still = atlas.background.filter((star) => star.twinkle === null);
  const twinkling = atlas.background.filter((star) => star.twinkle !== null);
  parts.push(
    `<g class="atlas-bg"><path d="${circlesPath(still)}"/>${twinkling
      .map(
        (star) =>
          `<circle class="atlas-twinkle" cx="${star.x}" cy="${star.y}" r="${star.r}" style="animation-delay:${2 + (star.twinkle ?? 0)}s"/>`,
      )
      .join("")}</g>`,
  );

  // 별자리 선과 이름
  const lines = atlas.constellations
    .filter((c) => c.points.length > 1)
    .map((c) => `M${c.points.map((p) => p.join(" ")).join("L")}`)
    .join("");
  parts.push(`<path class="atlas-constellation" d="${lines}"/>`);
  parts.push(
    `<g class="atlas-constellation-name">${atlas.constellations
      .map((c) => {
        const nearEdge = c.labelX > ATLAS_WIDTH * 0.8;
        // 최신 글 표시(반지름 22)와 겹치지 않게 그 별에서 시작하는 이름표는 더 띄운다.
        const gap = latest && c.firstSlug === latest.slug ? 28 : 0;
        const x = nearEdge ? c.labelX - gap : c.labelX - 4;
        const y = c.labelY - (gap ? 12 : 0);
        return `<text x="${x}" y="${y}" text-anchor="${nearEdge ? "end" : "start"}" data-series="${escapeXml(c.name)}">${escapeXml(c.name)}</text>`;
      })
      .join("")}</g>`,
  );

  // 최신 글 조준 표시
  if (latest) {
    const { x, y } = latest;
    parts.push(
      `<g class="atlas-latest"><circle class="atlas-latest__pulse" cx="${x}" cy="${y}" r="11"/>` +
        `<path d="${circlesPath([{ x, y, r: 11 }])}M${x} ${y - 22}v7m0 30v7M${x - 22} ${y}h7m30 0h7"/></g>`,
    );
  }

  // 보이는 별 — 종류별로 path 하나씩
  parts.push(
    ...bright.map((star) => `<circle cx="${star.x}" cy="${star.y}" r="17" fill="url(#atlas-glow)" class="atlas-star__glow"/>`),
    `<path class="atlas-star__core" d="${circlesPath(dim.map((s) => ({ ...s, r: 2.1 })))}"/>`,
    `<path class="atlas-star__core atlas-star__core--bright" d="${bright.map((s) => starPath({ ...s, r: 16 })).join("") + circlesPath(bright.map((s) => ({ ...s, r: 3.2 })))}"/>`,
  );

  // 링크·호버 강조·제목은 모든 별보다 위 층에 둬서, 떠오른 제목을 뒤쪽 별이 가리지 않게 한다.
  // 키보드 이동은 아래 최근 글 목록이 맡으므로 별 링크는 탭 순서에서 뺀다.
  parts.push(
    `<g>${atlas.stars
      .map(
        (star) =>
          `<a href="/blog/${encodeURIComponent(star.slug)}" tabindex="-1" class="atlas-star"${star.series ? ` data-series="${escapeXml(star.series)}"` : ""}>` +
          `<circle class="atlas-star__hit" cx="${star.x}" cy="${star.y}" r="14"/>${label(star)}</a>`,
      )
      .join("")}</g>`,
  );

  parts.push("</svg>");
  return parts.join("");
}
