// AWS SAA 학습 기록 글의 번호 계산과 초안 생성. CLI(new-saa-post.mjs)와 테스트가 함께 쓴다.

export const SAA_SERIES = "AWS SAA";
const SLUG_PATTERN = /^aws_saa_day_(\d{3})\.mdx$/;

/** content/posts 파일 목록에서 다음 회차 번호를 구한다. 시리즈 정렬이 slug 순이라 3자리로 맞춘다. */
export function nextSaaNumber(fileNames) {
  const used = fileNames.map((name) => SLUG_PATTERN.exec(name)?.[1]).filter(Boolean).map(Number);
  return used.length ? Math.max(...used) + 1 : 1;
}

export const saaSlug = (number) => `aws_saa_day_${String(number).padStart(3, "0")}`;

/** README의 태그 규칙: 주제 태그만 쓰고, AWS·SAA는 항상 붙인다. */
export function saaTags(extra) {
  const tags = ["AWS", "SAA", ...extra.split(",").map((tag) => tag.trim()).filter(Boolean)];
  return [...new Set(tags)];
}

export function buildSaaPost({ number, date, subtitle, studied, reviewed, tags }) {
  const day = String(number).padStart(3, "0");
  const range = [reviewed && `섹션 ${reviewed}을 복습하고`, studied && `섹션 ${studied}을 들었다`].filter(Boolean).join(", ");
  return [
    "---",
    `title: "AWS SAA Day ${day}: ${subtitle}"`,
    `date: "${date}"`,
    'summary: "TODO: 배운 내용부터 한 문장으로. 예: IAM 정책과 버킷 정책의 판정 순서, 스토리지 클래스 구분"',
    `tags: [${tags.join(", ")}]`,
    `series: "${SAA_SERIES}"`,
    'kind: "article"',
    "draft: true",
    "---",
    "",
    `오늘은 Udemy의 「Ultimate AWS Certified Solutions Architect Associate 2027」 강의에서 ${range || "TODO: 공부한 범위"}.`,
    "",
    "TODO: 공부한 방식, 퀴즈 결과, 정리 기준",
    "",
    "## 1. TODO: 핵심 개념",
    "",
    "| 구분 | 내용 |",
    "| --- | --- |",
    "| TODO | TODO |",
    "",
    "## 시험 포인트",
    "",
    "| 문제에 나오는 말 | 고를 답 |",
    "| --- | --- |",
    "| TODO | TODO |",
    "",
    "## 다음에 볼 것",
    "",
    "TODO",
    "",
  ].join("\n");
}
