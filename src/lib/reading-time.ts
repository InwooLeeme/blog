const CJK_CHARS_PER_MINUTE = 500;
const WORDS_PER_MINUTE = 200;
// 코드는 한 글자씩 읽지 않고 흐름을 훑으므로 글자 수가 아닌 줄 수로 센다
const CODE_LINES_PER_MINUTE = 40;

const CODE_FENCE = /^[ \t]*(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^[ \t]*\1[ \t]*$/gm;
const TAG = /<\/?[A-Za-z][\w.-]*(?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\}))?)*\s*\/?\s*>/g;
const CJK = /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
const WORD = /[\p{L}\p{N}]+(?:['’._-][\p{L}\p{N}]+)*/gu;

/** MDX 본문을 읽는 데 걸리는 시간(분, 최소 1). */
export function estimateReadingMinutes(content: string): number {
  let codeLines = 0;
  const prose = content
    .replace(CODE_FENCE, (_, _fence, code: string) => {
      codeLines += code.split("\n").filter((line) => line.trim()).length;
      return " ";
    })
    // 인라인 코드 안의 $는 수식 시작이 아니다
    .replace(/`([^`\n]*)`/g, (_, code: string) => code.replaceAll("$", " "))
    .replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g, " ")
    .replace(/^(?:import|export)\s.*$/gm, " ")
    .replace(/<!--[\s\S]*?-->|\{\/\*[\s\S]*?\*\/\}/g, " ")
    .replace(TAG, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/[^\s)>\]]+/g, " ");

  const cjkChars = prose.match(CJK)?.length ?? 0;
  const words = prose.replace(CJK, " ").match(WORD)?.length ?? 0;
  const minutes =
    cjkChars / CJK_CHARS_PER_MINUTE +
    words / WORDS_PER_MINUTE +
    codeLines / CODE_LINES_PER_MINUTE;
  return Math.max(1, Math.round(minutes));
}
