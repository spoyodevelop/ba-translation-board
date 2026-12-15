import { createHash, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dangerouslyDeleteByTag } from "@vercel/functions";
import { promosCacheTag } from "./promosApi.ts";

// 길이가 달라도 비교할 수 있고 걸린 시간으로 값을 짐작하지 못하게, 해시끼리 비교한다.
function isSameSecret(a: string, b: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

// worker가 홍보를 바꾼 뒤 불러 CDN에 남은 목록을 버린다. 누구나 부르면 캐시를 비켜 DB를 읽게 할 수 있어 비밀 값을 확인한다.
export function createPromosCacheApi(deps: { secret: string | undefined; purge(): Promise<void> }) {
  return async (request: IncomingMessage, response: ServerResponse) => {
    response.setHeader("Cache-Control", "no-store");
    if (request.method !== "DELETE") {
      response.statusCode = 405;
      response.setHeader("Allow", "DELETE");
      response.end();
      return;
    }
    const sent = request.headers.authorization ?? "";
    if (!deps.secret || !isSameSecret(sent, `Bearer ${deps.secret}`)) {
      response.statusCode = 401;
      response.end();
      return;
    }
    try {
      await deps.purge();
      response.statusCode = 204;
    } catch (cause) {
      console.error("Promo cache purge failed", cause);
      response.statusCode = 503;
    }
    response.end();
  };
}

export function createPromosCacheApiFromEnv(env: NodeJS.ProcessEnv) {
  return createPromosCacheApi({
    secret: env.PROMOS_CACHE_SECRET?.trim(),
    // 만료 표시만 하면 다음 방문자가 옛 목록을 한 번 더 본다. 내린 글이 남지 않게 지우고 새로 읽는다.
    // Vercel 밖에서는 아무 일도 하지 않고 끝나므로, 동작은 배포된 주소의 x-vercel-cache로 확인한다.
    purge: () => dangerouslyDeleteByTag(promosCacheTag),
  });
}
