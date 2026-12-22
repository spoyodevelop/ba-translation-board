import type { Source } from "../shared/post.ts";
import { siteAdapters } from "../sources/siteAdapters.ts";
import { SourceRequestError } from "../sources/requestError.ts";
import { toSourceRequestError } from "../sources/failurePolicy.ts";

type SourcePost = { source: Source };
type FetchBody<P extends SourcePost> = (post: P) => Promise<string>;

// 본문 요청이 막힌 사이트에는 정해진 시간 동안 요청을 보내지 않는다. 다른 사이트의 본문 요청은 그대로 보낸다.
// 작업마다 새로 만들면 대기를 잊으므로 worker가 하나만 만들어 계속 쓴다.
// DB의 request_cooldowns는 허용하는 scope가 스키마에 고정되어 있어 메모리에 둔다. 재시작하면 한 번 더 요청할 뿐이다.
export function createBodyGate(deps: {
  now: () => number;
  // 실제로 보낸 요청의 결과만 알린다.
  onBlocked(source: Source, error: unknown): void;
  onReached(source: Source): void;
}) {
  const closedUntil = new Map<Source, number>();

  return {
    async fetch<P extends SourcePost>(post: P, fetchBody: FetchBody<P>): Promise<string> {
      const { source } = post;
      const { blockedCooldownMs } = siteAdapters[source].body;
      if ((closedUntil.get(source) ?? 0) > deps.now())
        throw new SourceRequestError("본문 요청 대기 중입니다.", "cooldown");
      try {
        const html = await fetchBody(post);
        deps.onReached(source);
        return html;
      } catch (error) {
        const detail = toSourceRequestError(error);
        // 404는 사이트가 직접 답한 것이라 막힌 상태가 아니다.
        if (detail.status === 404) deps.onReached(source);
        const isBlocked = detail.kind === "blocked" || detail.status === 403;
        if (!isBlocked || blockedCooldownMs === 0) throw error;
        closedUntil.set(source, deps.now() + blockedCooldownMs);
        deps.onBlocked(source, detail);
        throw new SourceRequestError(detail.message, "cooldown", detail.status);
      }
    },
  };
}
