import type { NewPromo, StoredPromo } from "../database/promos.ts";
import type { ListedPost } from "../shared/post.ts";
import { siteAddresses, sources } from "../shared/sites.ts";
import { groupPromoCards } from "../promo/promoCards.ts";
import { isPromoShown, promoExpiresAt } from "../promo/lifetime.ts";
import { promoListing } from "../promo/promoBoard.ts";
import { readPromoFacts } from "../promo/readPromo.ts";
import { hasKnownAuthor } from "../promo/selectPromos.ts";
import { createPromoThumbnail } from "../promo/thumbnail.ts";
import { extractBodyImage } from "../sources/extractSources.ts";
import {
  decideFailure,
  isUnreadableArticle,
  toSourceRequestError,
} from "../sources/failurePolicy.ts";
import { siteAdapters } from "../sources/siteAdapters.ts";
import type { BoardJobContext } from "./boardPipelines.ts";
import { deferBlockedRequests } from "./requestCooldown.ts";
import { describeError } from "./describeError.ts";
import { createImageDownloader } from "./imageDownload.ts";
import { LostJobLeaseError } from "./lease.ts";
import type { PromoImageStore } from "./promoImages.ts";
import type { RefreshPromoList } from "./promoListCache.ts";

// 홍보는 하루 수십 건이라 자주 볼 필요가 없지만, 숨긴 글의 이미지도 이 간격으로 지우므로 너무 늦추지 않는다.
const collectionIntervalMs = 45 * 60_000;
// 다른 수집이 오래 밀리지 않도록 한 번에 조금씩 받는다. 남은 글은 다음 수집 때 이어 받는다.
const postsPerRun = 20;
const requestPauseMs = 1500;
const maxImageAttempts = 3;

// 이 글만이 아니라 사이트나 Blob이 막히거나 멈춘 상태라 남은 글도 처리하지 않는다.
class StopStepError extends Error {}

const hasUploadedFile = (promo: StoredPromo) =>
  promo.image.status === "stored" || promo.image.status === "uploading";

export type PromoServices = {
  images: PromoImageStore;
  // 사이트의 홍보 목록 캐시를 버리는 설정이 없으면 null이다.
  refreshList: RefreshPromoList | null;
};

export function createPromoCollector({ images, refreshList }: PromoServices) {
  // 재시작하면 한 번 더 수집할 뿐이라 마지막 시각을 메모리에만 둔다.
  let lastRunAt: number | null = null;
  // 알리지 못한 변경이다. 실패하면 남겨 두고 다음 수집 때 다시 알린다.
  let hasUnsentChange = false;

  return {
    // 홍보 때문에 번역·창작 작업이 실패하거나 다시 돌지 않도록, 실패는 기록만 하고 다음 수집 때 이어 간다.
    async collectIfDue(context: BoardJobContext): Promise<void> {
      const now = context.now();
      if (lastRunAt !== null && now - lastRunAt < collectionIntervalMs) return;
      lastRunAt = now;
      const run = createRun(context, images, () => {
        hasUnsentChange = true;
      });
      // 이미지까지 올린 뒤 한 번만 알린다. 글만 저장했을 때 알리면 이미지 없는 목록이 다시 캐시된다.
      const refresh = async () => {
        if (!hasUnsentChange || !refreshList) return 0;
        await refreshList(context.signal);
        hasUnsentChange = false;
        return 1;
      };
      const steps = {
        collect: run.collectNew,
        remove: run.removeUnused,
        upload: run.uploadMissing,
        refresh,
      };
      for (const [step, work] of Object.entries(steps)) {
        try {
          context.log({ event: `promos-${step}`, count: await work() });
        } catch (error) {
          context.signal.throwIfAborted();
          if (error instanceof LostJobLeaseError) throw error;
          context.log({ event: "promos-error", step, error: describeError(error) });
        }
      }
    },
  };
}

function createRun(context: BoardJobContext, images: PromoImageStore, markChanged: () => void) {
  const { signal, now } = context;
  const { promos, state } = context.repositories;
  const download = createImageDownloader(context.request);
  // 이번에 새로 모은 글의 이미지 주소다. 올릴 때 본문을 다시 읽지 않게 한다.
  // 아카 이미지 주소는 곧 만료되어 DB에 두지 않는다.
  const newImageUrls = new Map<string, string>();

  async function readArticle(
    post: ListedPost,
  ): Promise<{ html: string; imageUrl: string | null }> {
    if ((await state.nextRequestAt("sources")) > now())
      throw new StopStepError("본문 요청 대기 중입니다.");
    await context.sleep(requestPauseMs);
    try {
      const html = await context.fetchBody(post);
      const imageUrl = extractBodyImage(html, siteAddresses[post.source].origin) ?? null;
      return { html, imageUrl };
    } catch (error) {
      signal.throwIfAborted();
      const { body } = siteAdapters[post.source];
      const detail = toSourceRequestError(error);
      // 볼 수 없거나 형식이 다른 글 하나, 또는 막혀서 쉬는 사이트 하나 때문에 나머지를 멈추지 않는다.
      const canContinue =
        isUnreadableArticle(detail.status) ||
        ["missing-body", "invalid-response", "cooldown"].includes(detail.kind);
      if (canContinue) throw detail;
      const { pauseMs } = decideFailure(detail, body, body.maxAttempts);
      await state.deferRequests("sources", now() + pauseMs);
      throw new StopStepError("본문 요청이 막혔습니다.", { cause: detail });
    }
  }

  // 한 글의 실패는 기록하고 다음 글로 넘어간다.
  async function forEachPost<T extends ListedPost>(posts: T[], work: (post: T) => Promise<void>) {
    let count = 0;
    for (const post of posts) {
      signal.throwIfAborted();
      try {
        await work(post);
        count++;
      } catch (error) {
        signal.throwIfAborted();
        if (error instanceof LostJobLeaseError || error instanceof StopStepError) throw error;
        context.log({ event: "promo-error", postId: post.id, error: describeError(error) });
      }
    }
    return count;
  }

  async function listSite(source: ListedPost["source"]): Promise<ListedPost[]> {
    const { list } = siteAdapters[source];
    if ((await state.nextRequestAt(list.cooldownScope)) > now()) return [];
    // 같은 작업이 조금 전에 같은 사이트의 다른 목록을 읽었을 수 있다.
    await context.sleep(list.pagePauseMs);
    try {
      return await context.list(source, 1, promoListing);
    } catch (error) {
      signal.throwIfAborted();
      await deferBlockedRequests(state, list.cooldownScope, error, now());
      context.log({ event: "promo-list-error", source, error: describeError(error) });
      return [];
    }
  }

  async function collectNew(): Promise<number> {
    const listed: ListedPost[] = [];
    for (const source of sources) listed.push(...(await listSite(source)));
    // 홍보가 뜸하면 이미 내린 오래된 글도 목록에 남아 있다.
    const live = listed.filter(
      (post) => hasKnownAuthor(post) && promoExpiresAt(post.publishedAt, null) > now(),
    );
    const stored = await promos.findStoredIds(live.map((post) => post.id));
    const fresh = live
      .filter((post) => !stored.has(post.id))
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
      .slice(0, postsPerRun);
    return forEachPost(fresh, async (post) => {
      const { html, imageUrl } = await readArticle(post);
      const facts = readPromoFacts(post, html);
      const promo: NewPromo = {
        ...post,
        ...facts,
        expiresAt: promoExpiresAt(post.publishedAt, facts.mailOrder),
        hasImage: imageUrl !== null,
      };
      await promos.add(promo);
      markChanged();
      if (imageUrl !== null) newImageUrls.set(post.id, imageUrl);
    });
  }

  // 카드마다 이미지는 한 장만 쓴다. 이미 올린 글이 있으면 그 이미지를 계속 쓴다.
  function chooseImagePosts(stored: StoredPromo[]): StoredPromo[] {
    const shown = stored.filter((promo) => isPromoShown(promo, now()));
    return groupPromoCards(shown).flatMap((card) => {
      const canUpload = ({ image }: StoredPromo) =>
        image.status === "uploading" ||
        (image.status === "pending" && image.attempts < maxImageAttempts);
      return card.find((promo) => promo.image.status === "stored") ?? card.find(canUpload) ?? [];
    });
  }

  // 숨긴 글, 만료된 글, 같은 작가의 새 홍보에 밀려 화면에서 빠진 글의 이미지를 지운다.
  async function removeUnused(): Promise<number> {
    const stored = await promos.list();
    const chosen = new Set(chooseImagePosts(stored).map((promo) => promo.id));
    const unused = stored
      .filter((promo) => hasUploadedFile(promo) && !chosen.has(promo.id))
      .map((promo) => promo.id);
    if (unused.length > 0) {
      await images.remove(unused, signal);
      await promos.markImagesRemoved(unused);
      markChanged();
    }
    if ((await promos.deleteExpired(now())) > 0) markChanged();
    return unused.length;
  }

  async function uploadMissing(): Promise<number> {
    const waiting = chooseImagePosts(await promos.list())
      .filter((promo) => promo.image.status !== "stored")
      .slice(0, postsPerRun);
    return forEachPost(waiting, async (promo) => {
      const imageUrl = newImageUrls.get(promo.id) ?? (await readArticle(promo)).imageUrl;
      await promos.countImageAttempt(promo.id);
      if (!imageUrl) throw new Error("본문에서 이미지를 찾지 못했습니다.");
      const thumbnail = await createPromoThumbnail(await downloadImage(imageUrl));
      await promos.markImageUploading(promo.id);
      await promos.markImageStored(promo.id, await saveImage(promo.id, thumbnail));
      markChanged();
    });
  }

  async function saveImage(postId: string, thumbnail: Buffer): Promise<string> {
    try {
      return await images.save(postId, thumbnail, signal);
    } catch (error) {
      throw new StopStepError("썸네일을 올리지 못했습니다.", { cause: error });
    }
  }

  async function downloadImage(url: string): Promise<Uint8Array> {
    if ((await state.nextRequestAt("images")) > now())
      throw new StopStepError("이미지 요청 대기 중입니다.");
    await context.sleep(requestPauseMs);
    try {
      return (await download(url, signal)).bytes;
    } catch (error) {
      signal.throwIfAborted();
      const detail = toSourceRequestError(error);
      if (detail.status === 429) await state.deferRequests("images", now() + detail.retryAfterMs);
      if (detail.status === 403 || detail.status === 429)
        throw new StopStepError("이미지 요청이 막혔습니다.", { cause: detail });
      throw detail;
    }
  }

  return { collectNew, removeUnused, uploadMissing };
}
