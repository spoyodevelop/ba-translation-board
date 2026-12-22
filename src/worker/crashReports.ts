import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as Sentry from "@sentry/node";
import type { Source } from "../shared/post.ts";
import type { ArtworkPlatform } from "../database/artists.ts";
import type { JobRequest } from "../database/types";
import { describeError } from "./describeError.ts";

// Sentry 무료 플랜은 월 5천 건이다. 같은 실패가 작업마다 반복되면(예: 글 하나가 이틀간 563번 실패)
// 하루 만에 다 쓰므로, 같은 원인은 정해진 간격에 한 번만 보낸다.
const groupingReportIntervalMs = 24 * 60 * 60_000;
const jobReportIntervalMs = 60 * 60_000;
const loopReportIntervalMs = 60 * 60_000;
// DB·네트워크 일시 장애는 5초 간격 재시도로 대부분 몇 분 안에 풀린다. 그보다 길게 이어질 때만 알린다.
const loopEscalationMs = 5 * 60_000;
// 이미지는 목록과 다른 호스트에서 받는다. 이미지만 막히면 쌍만 보류되고 작업은 성공하므로 jobFailed로 드러나지 않는다.
// 수집은 10분 간격이라 한 시간이면 여섯 번 넘게 시도한 뒤다. 그동안 한 번도 받지 못했을 때만 알린다.
const imageEscalationMs = 60 * 60_000;
const imageReportIntervalMs = 60 * 60_000;
// 본문이 막히면 글이 보류될 뿐 작업은 성공하므로 jobFailed로 드러나지 않는다.
// 20분마다 한 번 요청하므로 한 시간이면 네 번쯤 연달아 막힌 뒤다.
const bodyEscalationMs = 60 * 60_000;
// 작가 조회는 작업을 실패시키지 않아 로그에만 남는다. 하루에 몇 건뿐이라 하루 동안 성공이 없을 때만 알린다.
const artistEscalationMs = 24 * 60 * 60_000;
const fatalReportIntervalMs = 60 * 60_000;
const fatalFlushTimeoutMs = 2000;
// 시작 실패는 PM2가 10초마다 재시작하며 반복되므로 간격을 프로세스 밖 파일에 남긴다.
// 무료 플랜에는 클라이언트 키 rate limit이 없어 Sentry 쪽에서 막을 수 없다.
// 재부팅하면 지워지는 임시 폴더에 둔다. 재부팅 뒤 첫 실패는 보내는 것이 맞다.
const fatalStateFile = join(tmpdir(), "translation-board-crash-reports.json");

export type CrashReporter = {
  // 같은 글의 그룹핑이 계속 실패하는지 알기 위한 기록이다. 일시적인 요청 실패도 함께 와서 알람 대상이 아니다.
  // 수집이 실제로 멈추면 재시도를 다 쓴 jobFailed로 알린다.
  groupingFailed(postId: string, error: unknown): void;
  // 재시도를 모두 쓴 작업만 보고한다. 중간 재시도는 로그로만 남긴다.
  jobFailed(request: JobRequest, message: string): void;
  // 작업 바깥(일정 등록·작업 가져오기)의 실패다. DB 장애 동안 5초마다 반복된다.
  loopFailed(error: unknown): void;
  // 루프가 한 바퀴를 실패 없이 돌았다. 연속 실패 시간을 다시 센다.
  loopRecovered(): void;
  // 이미지를 실제로 요청했다가 실패했다. 글 하나의 문제는 다른 이미지 성공으로 곧 풀리므로 계속 실패할 때만 알린다.
  imageDownloadFailed(error: unknown): void;
  // 이미지를 하나라도 받았다. 이미지 호스트에 닿는다는 뜻이므로 연속 실패 시간을 다시 센다.
  imageDownloadSucceeded(): void;
  // 사이트가 본문 요청을 막았다. 오래 이어질 때 한 번만 알리고, 풀렸다가 다시 막히면 새로 센다.
  bodyBlocked(source: Source, error: unknown): void;
  // 본문 요청이 사이트에 닿았다.
  bodyReached(source: Source): void;
  // 원작 작가를 묻는 요청이 실패했다. 성공 없이 오래 이어질 때 한 번만 알린다.
  artistLookupFailed(platform: ArtworkPlatform, error: unknown): void;
  artistLookupSucceeded(platform: ArtworkPlatform): void;
  // 프로세스를 끝내는 실패다. 종료 전에 전송을 기다린다.
  fatal(error: unknown): Promise<void>;
};

export const noCrashReports: CrashReporter = {
  groupingFailed() {},
  jobFailed() {},
  loopFailed() {},
  loopRecovered() {},
  imageDownloadFailed() {},
  imageDownloadSucceeded() {},
  bodyBlocked() {},
  bodyReached() {},
  artistLookupFailed() {},
  artistLookupSucceeded() {},
  async fatal() {},
};

// 원인이 다른 실패가 한 이슈로 합쳐지지 않도록 오류 이름과 코드로 나눈다.
// 메시지에는 주소·시각이 섞여 이슈가 잘게 쪼개지므로 쓰지 않는다.
function errorKind(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  const code = (value: unknown) =>
    value instanceof Error ? (value as { code?: unknown }).code : undefined;
  const detail = code(error) ?? code(error.cause);
  return typeof detail === "string" ? `${error.name}:${detail}` : error.name;
}

function jobKey(request: JobRequest): string {
  if (request.type === "collect")
    return `${request.type}:${request.board}:${request.source}`;
  return `${request.type}:${request.board}`;
}

// 성공 없이 이어진 실패가 기준 시간을 넘으면 한 번만 알린다. 성공하면 처음부터 다시 센다.
function createOutageWatch(escalationMs: number, now: () => number) {
  const outages = new Map<string, { since: number; reported: boolean }>();
  return {
    shouldReport(key: string): boolean {
      const outage = outages.get(key) ?? { since: now(), reported: false };
      outages.set(key, outage);
      if (outage.reported || now() - outage.since < escalationMs) return false;
      outage.reported = true;
      return true;
    },
    recovered(key: string) {
      outages.delete(key);
    },
  };
}

type CrashSink = Pick<
  typeof Sentry,
  "captureException" | "captureMessage" | "flush"
>;

export function startCrashReports(env: NodeJS.ProcessEnv): CrashReporter {
  const dsn = env.SENTRY_DSN?.trim();
  if (!dsn) return noCrashReports;
  Sentry.init({
    dsn,
    environment: env.NODE_ENV || "development",
    // 오류만 받는다. 성능 추적은 무료 할당량과 관계없이 지금 필요하지 않다.
    tracesSampleRate: 0,
    // 지역 변수에는 글 제목·작성자·토큰이, 브레드크럼에는 Healthchecks 비밀 URL과 로그 줄이 담길 수 있다.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    },
    beforeBreadcrumb: () => null,
    // SDK 기본값("warn")은 처리되지 않은 rejection 뒤에도 프로세스를 살려 둔다.
    // Node 기본 동작처럼 종료해야 PM2가 깨끗한 상태로 다시 띄운다.
    integrations: [Sentry.onUnhandledRejectionIntegration({ mode: "strict" })],
  });
  return createCrashReporter(Sentry, Date.now, fatalStateFile);
}

// 파일을 읽거나 쓰지 못하면 그냥 보낸다. 이 제한 때문에 보고가 빠지면 안 된다.
function readFatalState(file: string): Record<string, number> {
  try {
    const value: unknown = JSON.parse(readFileSync(file, "utf8"));
    if (value && typeof value === "object") return value as Record<string, number>;
  } catch {}
  return {};
}

function writeFatalState(file: string, state: Record<string, number>) {
  try {
    writeFileSync(file, JSON.stringify(state));
  } catch {}
}

export function createCrashReporter(
  sink: CrashSink,
  now: () => number = Date.now,
  // 없으면 치명적 오류를 제한 없이 보낸다. 한 프로세스는 한 번만 보내고 종료한다.
  fatalStatePath?: string,
): CrashReporter {
  const lastSentAt = new Map<string, number>();
  let loopFailingSince: number | null = null;
  let imageFailingSince: number | null = null;
  const bodyBlocks = createOutageWatch(bodyEscalationMs, now);
  const artistFailures = createOutageWatch(artistEscalationMs, now);
  function due(key: string, intervalMs: number): boolean {
    const last = lastSentAt.get(key);
    if (last !== undefined && now() - last < intervalMs) return false;
    lastSentAt.set(key, now());
    return true;
  }

  return {
    groupingFailed(postId, error) {
      if (!due(`grouping:${postId}`, groupingReportIntervalMs)) return;
      // Sentry 알람 규칙은 error 이상만 알린다. warning은 이슈로 쌓이기만 한다.
      sink.captureException(error, {
        level: "warning",
        fingerprint: ["grouping-error", postId],
        tags: { event: "grouping-error", postId },
      });
    },
    jobFailed(request, message) {
      const key = jobKey(request);
      if (!due(`job:${key}`, jobReportIntervalMs)) return;
      sink.captureMessage(`작업 최종 실패 (${key}): ${message}`, {
        level: "error",
        fingerprint: ["job-failed", key],
        tags: { event: "job-failed", job: key },
      });
    },
    loopFailed(error) {
      loopFailingSince ??= now();
      const persistent = now() - loopFailingSince >= loopEscalationMs;
      const level = persistent ? "error" : "warning";
      // 간격을 level마다 따로 세야 앞선 warning 때문에 지속 장애 알림이 한 시간 밀리지 않는다.
      if (!due(`loop:${level}`, loopReportIntervalMs)) return;
      sink.captureException(error, {
        level,
        fingerprint: ["worker-error", errorKind(error)],
        tags: { event: "worker-error" },
      });
    },
    loopRecovered() {
      loopFailingSince = null;
    },
    imageDownloadFailed(error) {
      imageFailingSince ??= now();
      const persistent = now() - imageFailingSince >= imageEscalationMs;
      const level = persistent ? "error" : "warning";
      if (!due(`image:${level}`, imageReportIntervalMs)) return;
      sink.captureException(error, {
        level,
        fingerprint: ["image-download-failed"],
        tags: { event: "image-download-failed" },
      });
    },
    imageDownloadSucceeded() {
      imageFailingSince = null;
    },
    bodyBlocked(source, error) {
      if (!bodyBlocks.shouldReport(source)) return;
      sink.captureException(error, {
        level: "error",
        fingerprint: ["body-blocked", source],
        tags: { event: "body-blocked", source },
      });
    },
    bodyReached(source) {
      bodyBlocks.recovered(source);
    },
    artistLookupFailed(platform, error) {
      if (!artistFailures.shouldReport(platform)) return;
      sink.captureException(error, {
        level: "error",
        fingerprint: ["artist-lookup-failed", platform],
        tags: { event: "artist-lookup-failed", platform },
      });
    },
    artistLookupSucceeded(platform) {
      artistFailures.recovered(platform);
    },
    async fatal(error) {
      const key = describeError(error);
      if (fatalStatePath) {
        const state = readFatalState(fatalStatePath);
        const last = state[key];
        const recentlySent =
          typeof last === "number" && now() - last < fatalReportIntervalMs;
        if (recentlySent) return;
        // 오래된 항목은 버려 파일이 커지지 않게 한다.
        const kept = Object.entries(state).filter(
          ([, sentAt]) => now() - sentAt < fatalReportIntervalMs,
        );
        writeFatalState(fatalStatePath, {
          ...Object.fromEntries(kept),
          [key]: now(),
        });
      }
      sink.captureException(error, {
        level: "fatal",
        tags: { event: "worker-fatal" },
      });
      await sink.flush(fatalFlushTimeoutMs);
    },
  };
}
