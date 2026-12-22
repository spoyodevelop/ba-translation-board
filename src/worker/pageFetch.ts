import { randomUUID } from "node:crypto";
import type { Page } from "puppeteer-core";

const pageRequestTimeoutMs = 15_000;

type PageWindow = typeof globalThis & {
  pageRequests?: Record<string, AbortController>;
};

// 사이트 문서를 연 탭 안에서 같은 출처 GET 요청을 보낸다. Cloudflare는 Node의 요청은 막고 실제 브라우저의
// 요청은 통과시키므로, 쿠키와 브라우저 지문이 그대로 실리는 페이지 안 fetch를 쓴다.
// ensureDocument는 요청 전에 탭이 그 출처의 문서를 열고 있게 한다.
export function createPageFetch(deps: {
  page: Page;
  origin: string;
  ensureDocument?: () => Promise<void>;
}): typeof fetch {
  return async (input, init) => {
    const original = new Request(input, init);
    const url = new URL(original.url);
    if (url.origin !== deps.origin || original.method !== "GET")
      throw new Error(
        `브라우저 요청은 ${deps.origin}의 GET 요청만 처리합니다.`,
      );
    original.signal.throwIfAborted();
    await deps.ensureDocument?.();
    original.signal.throwIfAborted();
    const key = randomUUID();
    const abort = () => {
      void deps.page
        .evaluate(
          (id) => (globalThis as PageWindow).pageRequests?.[id]?.abort(),
          key,
        )
        .catch(() => {});
    };
    original.signal.addEventListener("abort", abort, { once: true });
    try {
      const result = await deps.page.evaluate(
        async (href, id, timeoutMs) => {
          const requests = ((globalThis as PageWindow).pageRequests ||= {});
          const controller = new AbortController();
          requests[id] = controller;
          const timeout = setTimeout(() => controller.abort(), timeoutMs);
          try {
            const response = await fetch(href, {
              credentials: "same-origin",
              signal: controller.signal,
            });
            return {
              status: response.status,
              headers: [...response.headers.entries()],
              body: await response.text(),
            };
          } finally {
            clearTimeout(timeout);
            delete requests[id];
          }
        },
        url.href,
        key,
        pageRequestTimeoutMs,
      );
      original.signal.throwIfAborted();
      return new Response(result.body, {
        status: result.status,
        headers: result.headers,
      });
    } catch (error) {
      // 호출한 쪽이 중단하면 페이지 안 fetch는 이유 없는 AbortError로 끝난다.
      // 타임아웃 같은 실제 원인이 기록에 남도록 호출한 쪽의 중단 이유를 먼저 던진다.
      original.signal.throwIfAborted();
      throw error;
    } finally {
      original.signal.removeEventListener("abort", abort);
    }
  };
}
