/** 영어 문구와 영어 About 데이터. 한 번에 받아서 화면이 한꺼번에 바뀌게 한다. */
import { createRetryableLoader } from "./retryable-loader";

export const englishLoader = createRetryableLoader(async () => {
  const [{ en }, about] = await Promise.all([import("@/lib/i18n.en"), import("@/lib/about.en")]);
  return { messages: en, about };
});

export type English = Awaited<ReturnType<typeof englishLoader.load>>;
