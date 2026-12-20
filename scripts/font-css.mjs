/**
 * 생성된 폰트 CSS(src/app/styles/pretendard.css)를 읽어 검사하는 도구.
 * scripts/subset-fonts.py가 만든 규칙(블록 범위 + 마지막의 core 목록)이 지켜지는지,
 * 지금 글에 core에 없는 한글이 있는지를 본다.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

export const HANGUL_FIRST = 0xac00;
export const HANGUL_LAST = 0xd7a3;

/** @font-face 규칙을 선언 순서대로 { file, weight, ranges: [[lo, hi], ...] }로 */
export function parseFontFaces(css) {
  const faces = [];
  for (const block of css.matchAll(/@font-face\s*{([^}]*)}/g)) {
    const body = block[1];
    const file = body.match(/url\("[^"]*\/([^/"]+)\.woff2"\)/)?.[1];
    const weight = Number(body.match(/font-weight:\s*(\d+)/)?.[1]);
    const range = body.match(/unicode-range:\s*([^;]+);/)?.[1];
    if (!file || !range) continue;
    const ranges = range.split(",").map((part) => {
      const [lo, hi = lo] = part.trim().slice(2).split("-");
      return [parseInt(lo, 16), parseInt(hi, 16)];
    });
    faces.push({ file, weight, ranges });
  }
  return faces;
}

export function covers(face, codepoint) {
  return face.ranges.some(([lo, hi]) => lo <= codepoint && codepoint <= hi);
}

/** 화면에 나오지 않는 코드 주석 — subset-fonts.py의 CODE_COMMENT와 같은 규칙(폰트 생성은 Python, 검사는 Python 없이) */
const CODE_COMMENT = /\/\*[\s\S]*?\*\/|^\s*\/\/.*$|\s\/\/\s.*$/gm;

/** 글(content)과 화면 문구(src)에 쓰인 한글 음절. 테스트 파일과 코드 주석은 뺀다. */
export function usedHangul(root) {
  const found = new Set();
  const walk = (dir, exts) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, exts);
      else if (exts.some((ext) => entry.name.endsWith(ext)) && !entry.name.includes(".test.")) {
        let text = readFileSync(full, "utf8");
        if (/\.tsx?$/.test(entry.name)) text = text.replace(CODE_COMMENT, "");
        for (const ch of text.matchAll(/[\uac00-\ud7a3]/g)) found.add(ch[0].codePointAt(0));
      }
    }
  };
  walk(path.join(root, "content"), [".md", ".mdx"]);
  walk(path.join(root, "src"), [".ts", ".tsx"]);
  return found;
}
