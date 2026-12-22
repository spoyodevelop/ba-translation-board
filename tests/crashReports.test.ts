import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCrashReporter } from "../src/worker/crashReports.ts";

function recordingSink() {
  const sent: string[] = [];
  return {
    sent,
    sink: {
      captureException: (error: unknown, hint?: unknown) => {
        const { tags, level } = hint as {
          tags?: Record<string, string>;
          level?: string;
        };
        sent.push(`${level ?? "error"}:${tags?.event}:${(error as Error).message}`);
        return "";
      },
      captureMessage: (message: string) => {
        sent.push(message);
        return "";
      },
      flush: async () => true,
    },
  };
}

test("crash reports send the same grouping failure at most once a day per post", () => {
  let clock = 0;
  const { sent, sink } = recordingSink();
  const reports = createCrashReporter(sink, () => clock);
  for (let attempt = 0; attempt < 563; attempt++)
    reports.groupingFailed("dc-1", new Error("bad image"));
  reports.groupingFailed("dc-2", new Error("bad image"));
  assert.deepEqual(sent, [
    "warning:grouping-error:bad image",
    "warning:grouping-error:bad image",
  ]);
  clock += 24 * 60 * 60_000;
  reports.groupingFailed("dc-1", new Error("bad image"));
  assert.equal(sent.length, 3);
});

test("crash reports throttle job and loop failures hourly by job kind", () => {
  let clock = 0;
  const { sent, sink } = recordingSink();
  const reports = createCrashReporter(sink, () => clock);
  const arca = { type: "collect", board: "translation", source: "arca" } as const;
  const dc = { type: "collect", board: "translation", source: "dc" } as const;
  reports.jobFailed(arca, "blocked");
  reports.jobFailed(arca, "blocked");
  reports.jobFailed(dc, "blocked");
  reports.loopFailed(new Error("fetch failed"));
  reports.loopFailed(new Error("fetch failed"));
  assert.equal(sent.length, 3);
  clock += 60 * 60_000;
  reports.jobFailed(arca, "blocked");
  reports.loopFailed(new Error("fetch failed"));
  assert.equal(sent.length, 5);
});

test("loop failures alert only after five minutes of continuous failure and split issues by error kind", () => {
  let clock = 0;
  const fingerprints: string[][] = [];
  const { sent, sink } = recordingSink();
  const reports = createCrashReporter(
    {
      ...sink,
      captureException: (error, hint) => {
        fingerprints.push((hint as { fingerprint: string[] }).fingerprint);
        return sink.captureException(error, hint);
      },
    },
    () => clock,
  );
  const badGateway = () =>
    Object.assign(new Error("SERVER_ERROR: Server returned HTTP status 502"), {
      name: "LibsqlError",
      code: "SERVER_ERROR",
    });
  // 실제 장애는 Turso 502가 5분쯤 이어지다 저절로 풀렸다.
  for (; clock < 4 * 60_000; clock += 5000) reports.loopFailed(badGateway());
  reports.loopRecovered();
  clock += 60_000;
  for (let end = clock + 4 * 60_000; clock < end; clock += 5000)
    reports.loopFailed(badGateway());
  assert.deepEqual(sent, [
    "warning:worker-error:SERVER_ERROR: Server returned HTTP status 502",
  ]);
  for (let end = clock + 2 * 60_000; clock < end; clock += 5000)
    reports.loopFailed(badGateway());
  assert.deepEqual(sent.slice(1), [
    "error:worker-error:SERVER_ERROR: Server returned HTTP status 502",
  ]);
  assert.deepEqual(fingerprints[0], ["worker-error", "LibsqlError:SERVER_ERROR"]);
  const dns = new TypeError("fetch failed", {
    cause: Object.assign(new Error("getaddrinfo EAI_AGAIN db"), {
      code: "EAI_AGAIN",
    }),
  });
  clock += 60 * 60_000;
  reports.loopFailed(dns);
  assert.deepEqual(fingerprints.at(-1), ["worker-error", "TypeError:EAI_AGAIN"]);
});

test("image download failures alert only after an hour without any successful download", () => {
  let clock = 0;
  const { sent, sink } = recordingSink();
  const reports = createCrashReporter(sink, () => clock);
  const blocked = () => new Error("이미지 요청 실패: HTTP 403");
  // 수집은 10분마다 돈다. 중간에 한 번이라도 받으면 다시 센다.
  for (; clock < 50 * 60_000; clock += 10 * 60_000) reports.imageDownloadFailed(blocked());
  reports.imageDownloadSucceeded();
  for (let end = clock + 50 * 60_000; clock < end; clock += 10 * 60_000)
    reports.imageDownloadFailed(blocked());
  const errors = () => sent.filter((report) => report.startsWith("error:"));
  assert.equal(sent[0], "warning:image-download-failed:이미지 요청 실패: HTTP 403");
  assert.deepEqual(errors(), []);
  for (let end = clock + 20 * 60_000; clock < end; clock += 10 * 60_000)
    reports.imageDownloadFailed(blocked());
  assert.deepEqual(errors(), [
    "error:image-download-failed:이미지 요청 실패: HTTP 403",
  ]);
});

test("a blocked body source alerts once after an hour and starts over once a request gets through", () => {
  let clock = 0;
  const { sent, sink } = recordingSink();
  const reports = createCrashReporter(sink, () => clock);
  const block = (minutes: number) => {
    for (let end = clock + minutes * 60_000; clock < end; clock += 20 * 60_000)
      reports.bodyBlocked("dc", new Error("HTTP 403"));
  };
  block(60);
  reports.bodyReached("arca");
  assert.deepEqual(sent, []);
  block(24 * 60);
  assert.deepEqual(sent, ["error:body-blocked:HTTP 403"]);
  reports.bodyReached("dc");
  block(60);
  assert.equal(sent.length, 1);
  block(20);
  assert.equal(sent.length, 2);
});

test("artist lookups alert once after a day without any success, separately per site", () => {
  let clock = 0;
  const { sent, sink } = recordingSink();
  const reports = createCrashReporter(sink, () => clock);
  const hour = 60 * 60_000;
  const fail = () => reports.artistLookupFailed("x", new Error("X 응답 200"));
  fail();
  clock += 23 * hour;
  fail();
  reports.artistLookupSucceeded("x");
  fail();
  clock += 23 * hour;
  reports.artistLookupSucceeded("pixiv");
  fail();
  assert.deepEqual(sent, []);
  clock += hour;
  fail();
  clock += 48 * hour;
  fail();
  assert.deepEqual(sent, ["error:artist-lookup-failed:X 응답 200"]);
});

test("fatal crash reports without a state file are not throttled and wait for delivery", async () => {
  const { sent, sink } = recordingSink();
  let flushed = 0;
  const reports = createCrashReporter({
    ...sink,
    flush: async () => {
      flushed++;
      return true;
    },
  });
  await reports.fatal(new Error("getaddrinfo EAI_AGAIN"));
  await reports.fatal(new Error("getaddrinfo EAI_AGAIN"));
  assert.equal(sent.length, 2);
  assert.equal(flushed, 2);
});

test("fatal crash reports send the same startup failure once an hour across restarts", async () => {
  const directory = await mkdtemp(join(tmpdir(), "crash-reports-"));
  try {
    const file = join(directory, "state.json");
    let clock = 0;
    const { sent, sink } = recordingSink();
    const dns = () =>
      new TypeError("fetch failed", { cause: new Error("getaddrinfo EAI_AGAIN db") });
    // PM2 재시작마다 새 프로세스가 reporter를 새로 만든다.
    for (let restart = 0; restart < 360; restart++) {
      await createCrashReporter(sink, () => clock, file).fatal(dns());
      clock += 10_000;
    }
    assert.equal(sent.length, 1);
    await createCrashReporter(sink, () => clock, file).fatal(new Error("JEV_KEY를 설정하세요."));
    assert.equal(sent.length, 2);
    clock += 1;
    await createCrashReporter(sink, () => clock, file).fatal(dns());
    assert.equal(sent.length, 3);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("fatal crash reports are still sent when the state file is unusable", async () => {
  const { sent, sink } = recordingSink();
  const reports = createCrashReporter(sink, Date.now, "/nonexistent/dir/state.json");
  await reports.fatal(new Error("boom"));
  await reports.fatal(new Error("boom"));
  assert.equal(sent.length, 2);
});
