import { unstable_cache } from "next/cache";
import { siteConfig } from "@/lib/site";
import { fetchSvg, solvedacCardResponse } from "@/lib/solvedac-card";

// 정적 생성하면 빌드 때의 업스트림 실패가 그대로 굳으므로 요청 때 처리하고, 성공한 본문만 캐시한다.
// 1시간이 지나면 지난 본문을 먼저 내려주고 뒤에서 갱신하며, 갱신에 실패하면 지난 본문을 계속 쓴다.
export const dynamic = "force-dynamic";

const loadCard = unstable_cache(
  () => fetchSvg(siteConfig.solvedacCardUrl),
  ["solvedac-card", siteConfig.solvedacCardUrl],
  { revalidate: 3600 },
);

export function GET() {
  return solvedacCardResponse(siteConfig.solvedacCardUrl, loadCard);
}
