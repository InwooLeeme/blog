const MAX_BYTES = 1024 * 1024;
const TIMEOUT_MS = 5000;
const SVG_ROOT = /^\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--(?:(?!-->)[\s\S])*-->\s*)*<svg[\s>]/;

// fetch에 넘긴 signal은 헤더를 받은 뒤 GC에 따라 본문 읽기를 끊지 못할 수 있어 읽기마다 직접 확인한다.
function readOrAbort(reader: ReadableStreamDefaultReader<Uint8Array>, signal: AbortSignal) {
  return new Promise<ReadableStreamReadResult<Uint8Array>>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    reader
      .read()
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", onAbort));
  });
}

async function readLimited(res: Response, signal: AbortSignal): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) throw new Error("empty SVG");
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    // Content-Length는 압축 크기이거나 없을 수 있어 실제로 읽은 바이트를 센다.
    for (
      let chunk = await readOrAbort(reader, signal);
      !chunk.done;
      chunk = await readOrAbort(reader, signal)
    ) {
      size += chunk.value.byteLength;
      if (size > MAX_BYTES) throw new Error("SVG too large");
      text += decoder.decode(chunk.value, { stream: true });
    }
  } catch (error) {
    // cancel이 끝나지 않을 수 있어 기다리지 않는다.
    void reader.cancel().catch(() => {});
    throw error;
  }
  return text + decoder.decode();
}

/** 정상 SVG가 아니면 던진다. 던진 결과는 캐시에 남지 않는다. */
export async function fetchSvg(
  url: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = TIMEOUT_MS,
): Promise<string> {
  const signal = AbortSignal.timeout(timeoutMs);
  const res = await fetchImpl(url, {
    cache: "no-store",
    redirect: "error",
    signal,
  });
  if (res.status !== 200) throw new Error(`upstream status ${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/svg+xml")) throw new Error(`upstream content type ${type}`);
  const svg = await readLimited(res, signal);
  if (!SVG_ROOT.test(svg)) throw new Error("upstream body is not SVG");
  return svg;
}

export async function solvedacCardResponse(
  upstreamUrl: string,
  load: () => Promise<string>,
): Promise<Response> {
  let svg: string;
  try {
    svg = await load();
  } catch (error) {
    console.error("solved.ac card:", error);
    return new Response(null, {
      status: 307,
      headers: { Location: upstreamUrl, "Cache-Control": "no-store" },
    });
  }

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
      // CDN의 신선 기간은 브라우저(하루)보다 짧은 1시간이다. 카드가 최대 1시간 전 것이라는 뜻은 아니다.
      // 서버 캐시는 만료 뒤 갱신하는 동안이나 업스트림 장애 때 지난 본문을 내려준다.
      "CDN-Cache-Control": "s-maxage=3600",
      // 업스트림 SVG를 우리 출처에서 직접 열어도 스크립트가 실행되지 않게 한다.
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
