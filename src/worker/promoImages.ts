import { del, put } from "@vercel/blob";

// 홍보 썸네일을 공개 주소에 올리고 지운다. 글 ID로 찾으므로 주소 기록을 잃어도 지울 수 있다.
export type PromoImageStore = {
  save(postId: string, webp: Buffer, signal: AbortSignal): Promise<string>;
  // 없는 이미지를 지워도 실패하지 않는다.
  remove(postIds: string[], signal: AbortSignal): Promise<void>;
};

// 지운 이미지가 캐시에 오래 남지 않으면서 같은 이미지를 자주 다시 읽지 않을 만큼 둔다.
const cacheSeconds = 60 * 60;
const requestTimeoutMs = 30_000;

const pathOf = (postId: string) => `promo/${postId}.webp`;

export function createBlobPromoImages(token: string): PromoImageStore {
  const limited = (signal: AbortSignal) =>
    AbortSignal.any([signal, AbortSignal.timeout(requestTimeoutMs)]);
  return {
    async save(postId, webp, signal) {
      const { url } = await put(pathOf(postId), webp, {
        access: "public",
        token,
        contentType: "image/webp",
        addRandomSuffix: false,
        // 올린 뒤 기록에 실패하면 같은 주소에 다시 올린다.
        allowOverwrite: true,
        cacheControlMaxAge: cacheSeconds,
        abortSignal: limited(signal),
      });
      return url;
    },
    async remove(postIds, signal) {
      await del(postIds.map(pathOf), { token, abortSignal: limited(signal) });
    },
  };
}
