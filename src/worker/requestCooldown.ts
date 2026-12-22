import type { WorkerRepositories } from "../database/repositories.ts";
import type { RequestScope } from "../database/types";
import { blockedCooldownMs, isBlockedResponse } from "../sources/failurePolicy.ts";
import { SourceRequestError } from "../sources/requestError.ts";

// 요청이 막히거나 제한되면 같은 scope의 다음 요청을 모두 미룬다. 그 밖의 실패는 미루지 않는다.
export async function deferBlockedRequests(
  state: WorkerRepositories["state"],
  scope: RequestScope,
  error: unknown,
  now: number,
) {
  if (!(error instanceof SourceRequestError)) return;
  if (isBlockedResponse(error)) await state.deferRequests(scope, now + blockedCooldownMs);
  if (error.status === 429) await state.deferRequests(scope, now + error.retryAfterMs);
}
