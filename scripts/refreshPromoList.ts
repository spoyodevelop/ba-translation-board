import { promoListRefreshFromEnv } from "../src/worker/promoListCache.ts";

// 숨기기는 이미 DB에 반영됐으므로 실패해도 명령을 실패로 끝내지 않고, 늦게 바뀐다는 것만 알린다.
export async function refreshPromoList() {
  try {
    const refresh = promoListRefreshFromEnv(process.env);
    if (!refresh) {
      console.log("홍보 탭은 캐시가 만료된 뒤 바뀝니다(PROMOS_CACHE_URL 미설정).");
      return;
    }
    await refresh();
    console.log("홍보 탭에 바로 반영했습니다.");
  } catch (error) {
    console.error(`홍보 탭 캐시를 비우지 못했습니다. 만료된 뒤 바뀝니다: ${error instanceof Error ? error.message : error}`);
  }
}
