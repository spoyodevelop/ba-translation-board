import type { IncomingMessage, ServerResponse } from "node:http";
import { createPromoRepository } from "../database/promos.ts";
import type { StoredPromo } from "../database/promos.ts";
import { isPromoShown } from "../promo/lifetime.ts";
import { createPromos } from "../promo/promoCards.ts";
import type { Promo } from "../promo/types.ts";
import { createReadOnlyDatabase } from "./readOnlyDatabase.ts";

// 워커가 홍보를 바꾸면 이 태그로 캐시를 버리므로(promosCacheApi.ts) 평소에는 만료를 기다리지 않는다.
// 만료 시간은 알림이 실패했을 때 옛 목록이 남는 시간이라, 내린 글을 생각해 너무 길게 두지 않는다.
export const promosCacheTag = "promos";
const promoCdnCacheTtlSeconds = 60 * 60;
const promoCdnStaleSeconds = 30 * 60;

// 누구나 받는 응답이라 숨긴 글과 작성자 아이디를 빼고, 화면에 그릴 카드만 남긴다.
export function publicPromos(stored: StoredPromo[], now: number): Promo[] {
  return createPromos(
    stored
      .filter((promo) => isPromoShown(promo, now))
      .map(({ image, ...promo }) => ({
        ...promo,
        imageUrl: image.status === "stored" ? image.url : null,
      })),
  );
}

export function createPromosApi(reader: { load(): Promise<Promo[]> }) {
  return async (request: IncomingMessage, response: ServerResponse) => {
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.setHeader("Cache-Control", "no-store");
    if (request.method !== "GET") {
      response.statusCode = 405;
      response.setHeader("Allow", "GET");
      response.end(JSON.stringify({ error: "GET 요청만 지원합니다." }));
      return;
    }
    // CDN은 쿼리 문자열까지 캐시 키로 쓴다. 파라미터를 받아주면 요청마다 캐시를 비켜 DB를 읽게 된다.
    if ((request.url ?? "").includes("?")) {
      response.statusCode = 400;
      response.end(JSON.stringify({ error: "지원하지 않는 주소입니다." }));
      return;
    }
    try {
      const promos = await reader.load();
      response.setHeader(
        "Vercel-CDN-Cache-Control",
        `public, s-maxage=${promoCdnCacheTtlSeconds}, stale-while-revalidate=${promoCdnStaleSeconds}`,
      );
      response.setHeader("Vercel-Cache-Tag", promosCacheTag);
      response.end(JSON.stringify(promos));
    } catch (cause) {
      console.error("Promo query failed", cause);
      response.statusCode = 503;
      response.end(JSON.stringify({ error: "홍보를 불러오지 못했습니다. 잠시 후 다시 시도하세요." }));
    }
  };
}

export function createPromosApiFromEnv(env: NodeJS.ProcessEnv) {
  const database = createReadOnlyDatabase(env);
  return createPromosApi({
    async load() {
      return publicPromos(await createPromoRepository(database()).list(), Date.now());
    },
  });
}
