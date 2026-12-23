import { normalizeProblemTag } from "./problems.ts";

// 콘텐츠에 실제로 함께 쓰이는 같은 말만 합친다.
const TOPIC_ALIASES = new Map([
  ["다익스트라", "dijkstra"],
  ["펜윅_트리", "fenwick"],
  ["누적_합", "prefix_sum"],
  ["그래프", "graph"],
  ["자료_구조", "data_structure"],
  ["implement", "implementation"],
  ["implemention", "implementation"],
  ["bit_dp", "bitfield_dp"],
  ["dp_bitfield", "bitfield_dp"],
  ["bruteforcing", "brute_force"],
  ["sprague-grundy_theorem", "sprague_grundy"],
  ["hopcroftkarp", "bipartite_matching"],
]);

/** 어디서 풀었는지나 글의 큰 갈래일 뿐이라, 겹쳐도 내용이 관련 있다고 볼 수 없는 주제 */
const GENERIC_TOPICS = new Set([
  "atcoder", "boj", "leetcode", "jungol", "solved.ac",
  "알고리즘", "개발", "cs", "implementation",
]);

export function normalizeTopic(tag: string): string {
  const key = normalizeProblemTag(tag).toLowerCase().replace(/\s+/g, "_");
  return TOPIC_ALIASES.get(key) ?? key;
}

export function toTopics(tags: string[]): Set<string> {
  return new Set(tags.map(normalizeTopic).filter((t) => t && !GENERIC_TOPICS.has(t)));
}
