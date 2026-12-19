/**
 * 지금 글과 화면 문구에 쓰인 한글 중 core 폰트 묶음에 없는 글자를 알려 준다.
 * 없는 글자가 있어도 화면은 블록 파일로 제대로 그려지고, 그 페이지만 블록 파일을 더 받는다.
 * 많이 쌓였으면 scripts/subset-fonts.py로 다시 생성한다(README "본문 폰트 관리").
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { covers, parseFontFaces, usedHangul } from "./font-css.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(path.join(root, "src/app/styles/pretendard.css"), "utf8");
const core = parseFontFaces(css).find((face) => face.file === "BlogSans-Regular-hangul-core");
const missing = [...usedHangul(root)].filter((cp) => !covers(core, cp)).sort((a, b) => a - b);

if (missing.length === 0) {
  console.log("모든 한글이 core 폰트 묶음에 있습니다.");
} else {
  const message = `core 폰트 묶음에 없는 한글 ${missing.length}자: ${missing.map((cp) => String.fromCodePoint(cp)).join("")}`;
  // GitHub Actions에서는 경고 주석으로 남겨 PR에서 보이게 한다. 실패시키지는 않는다.
  console.log(process.env.GITHUB_ACTIONS ? `::warning title=core 폰트::${message}` : message);
  console.log("화면은 정상입니다. 쌓이면 scripts/subset-fonts.py로 다시 생성하세요.");
}
