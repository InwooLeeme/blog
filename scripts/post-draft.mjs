export const SUMMARY_TODO = "TODO: 요약";

export const officialSpelling = (title) => title.replace(/atcoder/gi, "AtCoder");

export const hasSummaryTodo = (text) => /^summary:\s*["']?TODO/m.test(text);
