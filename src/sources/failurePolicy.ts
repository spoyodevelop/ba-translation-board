import { SourceRequestError } from "./requestError.ts";
import type { SiteAdapter } from "./siteAdapters.ts";

type BodyRetryPolicy = Pick<SiteAdapter["body"], "maxAttempts" | "retryPauseMs">;

// 막힌 곳에 바로 다시 보내도 풀리지 않고 차단만 길어질 수 있어, 목록·본문·이미지 모두 이만큼 쉰다.
export const blockedCooldownMs = 20 * 60_000;
const defaultErrorPauseMs = 10_000;
const retryableKinds = [
  "network",
  "timeout",
  "missing-body",
  "invalid-response",
];

export type FailureDecision = {
  detail: SourceRequestError;
  pauseMs: number;
  shouldRetry: boolean;
  stopsCollection: boolean;
};

export function toSourceRequestError(error: unknown): SourceRequestError {
  if (error instanceof SourceRequestError) return error;
  const isTimeout =
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError");
  const message = error instanceof Error ? error.message : String(error);
  return new SourceRequestError(message, isTimeout ? "timeout" : "network");
}

// 사이트가 요청을 막았다는 응답이다.
export function isBlockedResponse(detail: SourceRequestError): boolean {
  return detail.kind === "blocked" || detail.status === 403;
}

function isRetryable(detail: SourceRequestError): boolean {
  const isRetryableHttp =
    detail.kind === "http" &&
    (detail.status === 429 || (detail.status || 0) >= 500);
  return isRetryableHttp || retryableKinds.includes(detail.kind);
}

function errorPauseMs(
  detail: SourceRequestError,
  policy: BodyRetryPolicy,
  attempt: number,
): number {
  // A hidden or missing article is not evidence of rate limiting.
  if (detail.status === 404) return 0;
  // 막힌 사이트의 대기는 bodyGate가 맡는다. 여기서 쉬면 사이트가 함께 쓰는 대기 때문에 다른 사이트까지 늦어진다.
  if (detail.kind === "cooldown") return 0;
  let pauseMs = policy.retryPauseMs(attempt);
  if (detail.status === 429) {
    pauseMs = detail.retryAfterMs || defaultErrorPauseMs;
  }
  return Math.max(pauseMs, detail.retryAfterMs);
}

export function decideFailure(
  error: unknown,
  policy: BodyRetryPolicy,
  attempt: number,
): FailureDecision {
  const detail = toSourceRequestError(error);
  const retryable = isRetryable(detail);
  const isLastAttempt = attempt >= policy.maxAttempts;
  const isBlocked = detail.kind === "cooldown" || isBlockedResponse(detail);
  return {
    detail,
    pauseMs: errorPauseMs(detail, policy, attempt),
    shouldRetry: retryable && !isLastAttempt,
    stopsCollection: isBlocked || (retryable && isLastAttempt),
  };
}
