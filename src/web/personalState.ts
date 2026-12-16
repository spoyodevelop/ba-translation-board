import { addFavorite, removeFavorite } from "../promo/favoriteArtists.ts";
import type { FavoriteArtist } from "../promo/favoriteArtists.ts";

export const personalKeys = {
  visits: "translation-board-visits",
  followedArtists: "translation-board-followed-artists",
  favoritePromoArtists: "translation-board-favorite-promo-artists",
};

// 팔로우한 원작 작가다. 지금 목록에 그 작가 글이 없어도 이름을 보여 줄 수 있게 이름도 둔다.
export type FollowedArtist = { key: string; name: string };
// 작가 키 규칙(src/sources/originalArtists.ts의 artistIdentity)과 맞춘다.
const artistKey = /^(x:[a-z0-9_]{1,15}|pixiv:[1-9]\d*)$/;
type BrowserStorage = Pick<Storage, "getItem" | "setItem">;
// 홍보 작성자 키 규칙(src/promo/types.ts의 promoAuthorKey)과 맞춘다.
const promoAuthor = /^(arca|dc) \S/;
const postId = /^(arca|dc)-\d+$/;


export function createPersonalStateStore(storage: BrowserStorage) {
  function readVisits(): Set<string> {
    const value: unknown = JSON.parse(
      storage.getItem(personalKeys.visits) || "[]",
    );
    if (!Array.isArray(value))
      throw new Error("방문 기록 형식이 올바르지 않아요.");
    return new Set(
      value.filter(
        (id): id is string => typeof id === "string" && postId.test(id),
      ),
    );
  }
  function readFollowedArtists(): FollowedArtist[] {
    const value: unknown = JSON.parse(
      storage.getItem(personalKeys.followedArtists) || "[]",
    );
    if (!Array.isArray(value))
      throw new Error("팔로우한 작가 형식이 올바르지 않아요.");
    const artists = new Map<string, FollowedArtist>();
    for (const entry of value) {
      if (!entry || typeof entry !== "object") continue;
      const artist = entry as Record<string, unknown>;
      if (typeof artist.key !== "string" || !artistKey.test(artist.key)) continue;
      if (typeof artist.name !== "string" || artist.name === "") continue;
      artists.set(artist.key, { key: artist.key, name: artist.name });
    }
    return [...artists.values()];
  }
  function saveFollowedArtists(artists: FollowedArtist[]) {
    storage.setItem(personalKeys.followedArtists, JSON.stringify(artists));
    return artists;
  }
  // 홍보의 제목이나 이미지는 저장하지 않는다. 작가가 글을 내리면 여기서도 보이지 않아야 한다.
  function readFavoritePromoArtists(): FavoriteArtist[] {
    const value: unknown = JSON.parse(
      storage.getItem(personalKeys.favoritePromoArtists) || "[]",
    );
    if (!Array.isArray(value))
      throw new Error("관심 작가 형식이 올바르지 않아요.");
    return value
      .filter((entry) => Array.isArray(entry))
      .map((keys: unknown[]) =>
        keys.filter((key): key is string => typeof key === "string" && promoAuthor.test(key)),
      )
      .filter((artist) => artist.length > 0);
  }
  function saveFavoritePromoArtists(artists: FavoriteArtist[]) {
    storage.setItem(personalKeys.favoritePromoArtists, JSON.stringify(artists));
    return artists;
  }
  return {
    readVisits,
    readFollowedArtists,
    readFavoritePromoArtists,
    addFavoritePromoArtist(artist: FavoriteArtist): FavoriteArtist[] {
      return saveFavoritePromoArtists(addFavorite(readFavoritePromoArtists(), artist));
    },
    removeFavoritePromoArtist(artist: FavoriteArtist): FavoriteArtist[] {
      return saveFavoritePromoArtists(removeFavorite(readFavoritePromoArtists(), artist));
    },
    // 다른 탭에서 바꾼 목록을 덮어쓰지 않도록 저장된 값을 다시 읽어 고친다.
    follow(artist: FollowedArtist): FollowedArtist[] {
      if (!artistKey.test(artist.key)) throw new Error("작가 키가 올바르지 않아요.");
      const others = readFollowedArtists().filter((a) => a.key !== artist.key);
      return saveFollowedArtists([...others, artist]);
    },
    unfollow(key: string): FollowedArtist[] {
      return saveFollowedArtists(
        readFollowedArtists().filter((artist) => artist.key !== key),
      );
    },
    visit(id: string, current: Set<string>): Set<string> {
      if (!postId.test(id)) throw new Error("글 ID가 올바르지 않아요.");
      const visits = new Set([...readVisits(), ...current, id]);
      storage.setItem(personalKeys.visits, JSON.stringify([...visits]));
      return visits;
    },
  };
}
