import { sourceCacheVersion } from "../sources/sourceCache.ts";
import { isUnreadableArticle } from "../sources/failurePolicy.ts";
import { JEV_MATCH_THRESHOLD } from "../grouping/evaluateWithJev.ts";
import { titleSimilarity } from "../grouping/titleSimilarity.ts";
import {
  postPairKey,
  findTitleCandidates,
  candidateWindowMs,
} from "../grouping/findCandidates.ts";
import type { createNodeTitleMatcher } from "./titles.ts";
import type { Post } from "../shared/post";
import type { MatchChange } from "../database/types";
import type { WorkerRepositories } from "../database/repositories.ts";
import type { WorkerLog } from "./log.ts";
import type { createNodeSourceCollector } from "./sources.ts";
import type { createNodeImageCollector } from "./images.ts";
import {
  compareFingerprints,
  isImageMatch,
  NODE_IMAGE_FINGERPRINT_VERSION,
} from "../sources/imageHash.ts";

export const NODE_GROUPING_VERSION =
  "node-source-first48h-jev095-v2-grid3-title010-v1";
const imageComparisonTimeoutMs = 10_000;
const candidateImageBatchSize = 3;
const minimumRegionContrast = 12;
// 제목 관련성이 낮은 후보는 이미지 비교에서 제외하고, 누락되는 중복은 수동 판정으로 보완한다.
export const MINIMUM_IMAGE_TITLE_SIMILARITY = 0.1;

// 사이트가 막혀 본문을 읽지 못한 글이다. 미처리로 남아 다음 수집에서 다시 고른다.
export class PostDeferredError extends Error {}

export function createNodeGrouper(deps: {
  repositories: WorkerRepositories;
  sources: ReturnType<typeof createNodeSourceCollector>;
  images: ReturnType<typeof createNodeImageCollector>;
  titles: Pick<ReturnType<typeof createNodeTitleMatcher>, "lookup">;
  log?: WorkerLog;
  signal: AbortSignal;
  now?: () => number;
}) {
  const now = deps.now || Date.now;
  return {
    async process(
      target: Post,
    ): Promise<{ comparedCount: number; groupedCount: number }> {
      deps.signal.throwIfAborted();
      const started = performance.now();
      let stage = "source",
        titleMs = 0,
        imageMs = 0;
      let candidateCount = 0,
        cachedSourceMatchCount = 0;
      let imageCandidateCount = 0,
        imageSkippedCandidateCount = 0;
      const deferred: string[] = [];
      let deferredError: string | null = null;
      // 대상 글의 기존 연결만 쓰므로 그것만 읽는다. 연결 전체를 읽으면 글마다 연결 수만큼 읽기 비용이 든다.
      // 한 원문의 여러 번역은 연결 쌍들이 웹에서 합쳐져 한 묶음이 되므로 이 글의 연결만 알면 된다.
      const existing = await deps.repositories.grouping.listMatchesInvolving([
        target.id,
      ]);
      const changes = new Map<string, MatchChange>();
      // 재판정에서 채택하지 않은 기존 근거는 그 쌍을 판단했을 때만 삭제한다. 보류한 쌍은 changes에서 빠져 그대로 남는다.
      for (const match of existing) {
        const otherId =
          match.firstPostId === target.id
            ? match.secondPostId
            : match.firstPostId;
        changes.set(otherId, {
          firstPostId: target.id,
          secondPostId: otherId,
          match: null,
        });
      }
      const sourceStarted = performance.now();
      const targetSource = (await deps.sources.lookup([target]))[target.id];
      let sourceMs = Math.round(performance.now() - sourceStarted);
      if (!targetSource) throw new Error(`본문 조회 실패: ${target.id}`);

      // 일시적인 이미지 실패로 글 전체 판정을 버리지 않도록, 판단하지 못한 쌍만 저장에서 뺀다.
      function defer(candidates: Post[], error: string) {
        for (const candidate of candidates) {
          changes.delete(candidate.id);
          deferred.push(candidate.id);
        }
        deferredError ??= error;
      }

      async function decide() {
        if (targetSource.kind === "failed") {
          if (isUnreadableArticle(targetSource.status)) {
            stage = "unreadable";
            return;
          }
          const message = `본문 조회 실패: ${target.id}: ${targetSource.error}`;
          if (targetSource.deferred) throw new PostDeferredError(message);
          throw new Error(message);
        }
        if (targetSource.kind === "found") {
          const time = Date.parse(target.publishedAt);
          const searchStarted = performance.now();
          const matches = await deps.repositories.caches.findSourceMatches({
            source: target.source,
            sourceKeys: targetSource.sources.map((source) => source.key),
            since: time - candidateWindowMs,
            until: time + candidateWindowMs,
            version: sourceCacheVersion,
            now: now(),
          });
          sourceMs += Math.round(performance.now() - searchStarted);
          cachedSourceMatchCount = matches.length;
          for (const cached of matches) {
            changes.set(cached.post.id, {
              firstPostId: target.id,
              secondPostId: cached.post.id,
              match: {
                firstPostId: target.id,
                secondPostId: cached.post.id,
                sourceKeys: cached.sourceKeys,
                imageEvidence: null,
                titleEvidence: null,
                creativeEvidence: null,
                algorithmVersion: NODE_GROUPING_VERSION,
                matchedAt: now(),
              },
            });
          }
          // 출처 ID가 다른 중복은 허용하고, 미등록 출처를 이미지 비교로 넘기지 않는다.
          return;
        }
        const nearby = await deps.repositories.posts.listRecent(
          Date.parse(target.publishedAt) - candidateWindowMs,
        );
        const candidates = findTitleCandidates(target, nearby);
        for (const otherId of changes.keys()) {
          if (candidates.some((post) => post.id === otherId)) continue;
          const other = await deps.repositories.posts.get(otherId);
          if (other) candidates.push(other);
        }
        candidateCount = candidates.length;
        for (const candidate of candidates) {
          changes.set(candidate.id, {
            firstPostId: target.id,
            secondPostId: candidate.id,
            match: null,
          });
        }
        if (candidates.length === 0) return;
        stage = "jev";
        const titleStarted = performance.now();
        const decisions = await deps.titles.lookup(target, candidates);
        titleMs = Math.round(performance.now() - titleStarted);
        const titleMatches = new Map(
          decisions
            .filter((decision) => decision.probability >= JEV_MATCH_THRESHOLD)
            .map((decision) => [
              postPairKey(decision.firstPostId, decision.secondPostId),
              decision,
            ]),
        );
        if (titleMatches.size > 0) {
          for (const candidate of candidates) {
            const titleEvidence = titleMatches.get(
              postPairKey(target.id, candidate.id),
            );
            if (!titleEvidence) continue;
            changes.get(candidate.id)!.match = {
              firstPostId: target.id,
              secondPostId: candidate.id,
              sourceKeys: [],
              imageEvidence: null,
              titleEvidence,
              creativeEvidence: null,
              algorithmVersion: NODE_GROUPING_VERSION,
              matchedAt: now(),
            };
          }
          return;
        }
        const imageCandidates = candidates.filter(
          (candidate) =>
            titleSimilarity(target.title, candidate.title) >=
            MINIMUM_IMAGE_TITLE_SIMILARITY,
        );
        imageCandidateCount = imageCandidates.length;
        imageSkippedCandidateCount = candidates.length - imageCandidates.length;
        if (imageCandidates.length === 0) return;
        stage = "image";
        const imageStarted = performance.now();
        const signal = AbortSignal.any([
          deps.signal,
          AbortSignal.timeout(imageComparisonTimeoutMs),
        ]);
        const image = await deps.images.lookup(target, targetSource, signal);
        deps.signal.throwIfAborted();
        if (image.kind === "failed" && !isUnreadableArticle(image.status))
          defer(
            imageCandidates,
            `이미지 조회 실패: ${target.id}: ${image.error}`,
          );
        if (image.kind === "found") {
          for (
            let offset = 0;
            offset < imageCandidates.length;
            offset += candidateImageBatchSize
          ) {
            // 비교 시간을 다 쓰면 남은 후보는 본문도 읽지 않고 다음 수집으로 넘긴다.
            if (signal.aborted) {
              defer(
                imageCandidates.slice(offset),
                "이미지 비교 시간 초과",
              );
              break;
            }
            const batch = imageCandidates.slice(
              offset,
              offset + candidateImageBatchSize,
            );
            const lookupStarted = performance.now();
            const sources = await deps.sources.lookup(batch);
            sourceMs += Math.round(performance.now() - lookupStarted);
            deps.signal.throwIfAborted();
            // 본문 조회 실패도 images.lookup이 같은 실패 결과로 돌려준다.
            const results = await Promise.all(
              batch.map(async (candidate) => {
                const source = sources[candidate.id];
                if (!source) throw new Error(`본문 조회 실패: ${candidate.id}`);
                return deps.images.lookup(candidate, source, signal);
              }),
            );
            deps.signal.throwIfAborted();
            for (let index = 0; index < batch.length; index++) {
              const candidate = batch[index];
              const other = results[index];
              if (other.kind === "failed" && !isUnreadableArticle(other.status)) {
                defer(
                  [candidate],
                  `이미지 조회 실패: ${candidate.id}: ${other.error}`,
                );
                continue;
              }
              if (other.kind !== "found") continue;
              const evidence = compareFingerprints(
                image.fingerprint,
                other.fingerprint,
                minimumRegionContrast,
                NODE_IMAGE_FINGERPRINT_VERSION,
              );
              if (!isImageMatch(evidence)) continue;
              changes.get(candidate.id)!.match = {
                firstPostId: target.id,
                secondPostId: candidate.id,
                sourceKeys: [],
                imageEvidence: evidence,
                titleEvidence: null,
                creativeEvidence: null,
                algorithmVersion: NODE_GROUPING_VERSION,
                matchedAt: now(),
              };
            }
          }
        }
        imageMs = Math.round(performance.now() - imageStarted);
      }
      await decide();
      deps.signal.throwIfAborted();
      // 처리 완료는 글 단위로만 남길 수 있다. 보류한 쌍이 있으면 미처리로 두어 다음 수집에서 다시 고른다.
      // 그때 판단한 쌍의 출처·이미지는 캐시에서 읽으므로 사실상 실패한 이미지만 다시 받는다.
      const decidedAll = deferred.length === 0;
      await deps.repositories.grouping.commit({
        comparisons: [...changes.values()],
        processed: decidedAll
          ? [
              {
                postId: target.id,
                algorithmVersion: NODE_GROUPING_VERSION,
                processedAt: now(),
              },
            ]
          : [],
      });
      const groupedCount = [...changes.values()].filter(
        (change) => change.match !== null,
      ).length;
      deps.log?.({
        event: "grouping-decision",
        postId: target.id,
        stage,
        algorithmVersion: NODE_GROUPING_VERSION,
        sourceOutcome: targetSource.kind,
        candidateCount,
        cachedSourceMatchCount,
        imageCandidateCount,
        imageSkippedCandidateCount,
        // 같은 후보가 계속 보류되는지 로그로 추적한다.
        deferredIds: deferred,
        deferredError,
        matchedCount: groupedCount,
        elapsedMs: Math.round(performance.now() - started),
        titleMs,
        sourceMs,
        imageMs,
      });
      return { comparedCount: changes.size, groupedCount };
    },
  };
}
