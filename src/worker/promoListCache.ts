const requestTimeoutMs = 10_000;

export type RefreshPromoList = (signal?: AbortSignal) => Promise<void>;

// 사이트가 캐시한 홍보 목록을 버리게 한다. 설정하지 않으면 null이고, 목록은 캐시 시간이 지나야 바뀐다.
export function promoListRefreshFromEnv(
  env: NodeJS.ProcessEnv,
  request: typeof fetch = fetch,
): RefreshPromoList | null {
  const url = env.PROMOS_CACHE_URL?.trim();
  const secret = env.PROMOS_CACHE_SECRET?.trim();
  if (!url && !secret) return null;
  if (!url || !secret)
    throw new Error("PROMOS_CACHE_URL과 PROMOS_CACHE_SECRET을 함께 설정하세요.");
  return async (signal) => {
    const timeout = AbortSignal.timeout(requestTimeoutMs);
    const response = await request(url, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${secret}` },
      // 다른 주소로 넘어가며 비밀 값을 보내지 않는다.
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    await response.body?.cancel();
    if (!response.ok) throw new Error(`홍보 목록 캐시 삭제: HTTP ${response.status}`);
  };
}
