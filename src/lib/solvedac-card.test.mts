import assert from "node:assert/strict";
import test from "node:test";
import { fetchSvg, solvedacCardResponse } from "./solvedac-card.ts";

const URL_UPSTREAM = "https://example.test/card.svg";
const SVG = '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>';

const svgHeaders = { "content-type": "image/svg+xml" };

function respond(fetchImpl: typeof fetch, timeoutMs?: number) {
  return solvedacCardResponse(URL_UPSTREAM, () => fetchSvg(URL_UPSTREAM, fetchImpl, timeoutMs));
}

function assertFallback(res: Response) {
  assert.equal(res.status, 307);
  assert.equal(res.headers.get("location"), URL_UPSTREAM);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("cdn-cache-control"), null);
}

test("성공하면 SVG를 캐시 헤더(브라우저 하루, CDN 1시간)와 보안 헤더를 붙여 그대로 내려준다", async () => {
  const requested: string[] = [];
  const res = await respond(async (input) => {
    requested.push(String(input));
    return new Response(SVG, { headers: svgHeaders });
  });

  assert.deepEqual(requested, [URL_UPSTREAM]);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), SVG);
  assert.equal(res.headers.get("content-type"), "image/svg+xml; charset=utf-8");
  assert.equal(res.headers.get("cache-control"), "public, max-age=86400");
  assert.equal(res.headers.get("cdn-cache-control"), "s-maxage=3600");
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(
    res.headers.get("content-security-policy"),
    "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
  );
});

test("업스트림이 500이면 캐시 없이 원본으로 보낸다", async () => {
  assertFallback(await respond(async () => new Response(SVG, { status: 500, headers: svgHeaders })));
});

test("Content-Type이 SVG가 아니면 원본으로 보낸다", async () => {
  assertFallback(
    await respond(async () => new Response(SVG, { headers: { "content-type": "text/html" } })),
  );
});

test("본문이 SVG가 아니면 원본으로 보낸다", async () => {
  assertFallback(
    await respond(async () => new Response("<html><svg></svg></html>", { headers: svgHeaders })),
  );
});

test("fetch가 예외를 던지면 원본으로 보낸다", async () => {
  assertFallback(
    await respond(async () => {
      throw new TypeError("fetch failed");
    }),
  );
});

test("응답이 제한 시간을 넘기면 원본으로 보낸다", async () => {
  const hang: typeof fetch = (_input, init) =>
    new Promise((_resolve, reject) => {
      // AbortSignal.timeout의 타이머는 프로세스를 붙잡지 않으므로 대신 붙잡아 둔다.
      const keepAlive = setTimeout(() => reject(new Error("signal not aborted")), 2000);
      init?.signal?.addEventListener("abort", () => {
        clearTimeout(keepAlive);
        reject(init.signal?.reason);
      });
    });

  await assert.rejects(fetchSvg(URL_UPSTREAM, hang, 10), { name: "TimeoutError" });
  assertFallback(await respond(hang, 10));
});

test("본문이 1MB를 넘으면 원본으로 보낸다", async () => {
  const huge = `<svg>${" ".repeat(1024 * 1024)}</svg>`;
  assertFallback(await respond(async () => new Response(huge, { headers: svgHeaders })));
});

/** 한 조각만 보내고 멈추며 signal을 무시하는 본문. 제한 시간 안에 안 끝나면 "hung"을 돌려준다. */
async function respondToStalledBody(headerDelayMs: number) {
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    start: (controller) => controller.enqueue(new TextEncoder().encode("<svg>")),
    cancel: () => {
      cancelled = true;
      return new Promise<void>(() => {});
    },
  });
  let guard: ReturnType<typeof setTimeout> | undefined;
  const result = await Promise.race([
    respond(async () => {
      await new Promise((resolve) => setTimeout(resolve, headerDelayMs));
      return new Response(body, { headers: svgHeaders });
    }, 20),
    new Promise<"hung">((resolve) => {
      guard = setTimeout(() => resolve("hung"), 1000);
    }),
  ]);
  clearTimeout(guard);
  assert.notEqual(result, "hung");
  assertFallback(result as Response);
  assert.equal(cancelled, true);
}

test("본문이 중간에 멈추면 signal과 무관하게 제한 시간에 원본으로 보낸다", async () => {
  await respondToStalledBody(0);
});

test("헤더를 받았을 때 이미 제한 시간이 지났어도 원본으로 보낸다", async () => {
  await respondToStalledBody(60);
});

test("<svg> 없이 주석만 수천 개여도 바로 원본으로 보낸다", async () => {
  const comments = "<!---->".repeat(5000);
  const started = performance.now();
  assertFallback(await respond(async () => new Response(comments, { headers: svgHeaders })));
  assert.ok(performance.now() - started < 1000);
});

test("주석 뒤에 <svg>가 오면 받아들인다", async () => {
  const svg = `${"<!-- a -> b -->\n".repeat(5000)}<svg></svg>`;
  const res = await respond(async () => new Response(svg, { headers: svgHeaders }));
  assert.equal(res.status, 200);
});

test("업스트림 리다이렉트는 따라가지 않는다", async () => {
  let redirect: RequestRedirect | undefined;
  await respond(async (_input, init) => {
    redirect = init?.redirect;
    return new Response(SVG, { headers: svgHeaders });
  });
  assert.equal(redirect, "error");
});
