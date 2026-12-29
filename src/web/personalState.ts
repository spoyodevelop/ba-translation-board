import { addFavorite, removeFavorite } from "../promo/favoriteArtists.ts";
import type { FavoriteArtist } from "../promo/favoriteArtists.ts";
import { boardConfigs } from "../shared/boards.ts";
import type { Board } from "../shared/boards.ts";

export const personalKeys = {
  visits: "translation-board-visits",
  readPlaces: "translation-board-read-places",
  followedArtists: "translation-board-followed-artists",
  favoritePromoArtists: "translation-board-favorite-promo-artists",
};

// 팔로우한 원작 작가다. 지금 목록에 그 작가 글이 없어도 이름을 보여 줄 수 있게 이름도 둔다.
export type FollowedArtist = { key: string; name: string };
// 작가 키 규칙(src/sources/originalArtists.ts의 artistIdentity)과 맞춘다.
const artistKey = /^(x:[a-z0-9_]{1,15}|pixiv:[1-9]\d*)$/;
// 탭마다 어디까지 봤는지다. readUntil은 지난 방문까지 연 글 중 가장 최신 글의 시각이고 이번 방문 동안 바뀌지 않는다.
// openedUntil은 이번에 연 글까지 넣은 시각으로, 다시 방문하면 readUntil이 된다.
export type ReadPlace = { readUntil: number | null; openedUntil: number | null; seenAt: number };
export type ReadPlaces = Partial<Record<Board, ReadPlace>>;
// 원문을 읽고 돌아오거나 새로고침한 것을 재방문으로 치면 보는 중에 선이 옮겨 간다. 이 시간 넘게 비워야 재방문이다.
const revisitGapMs = 60 * 60_000;

function isReadPlace(value: unknown): value is ReadPlace {
  if (typeof value !== "object" || value === null) return false;
  const { readUntil, openedUntil, seenAt } = value as Record<string, unknown>;
  const isTime = (time: unknown) => time === null || Number.isFinite(time);
  return isTime(readUntil) && isTime(openedUntil) && Number.isFinite(seenAt);
}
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
  function readReadPlaces(): ReadPlaces {
    const value: unknown = JSON.parse(storage.getItem(personalKeys.readPlaces) || "{}");
    if (typeof value !== "object" || value === null)
      throw new Error("읽은 위치 형식이 올바르지 않아요.");
    return Object.fromEntries(
      Object.entries(value).filter(
        ([board, place]) => Object.hasOwn(boardConfigs, board) && isReadPlace(place),
      ),
    );
  }
  // 오래 비웠다 왔으면 지난 방문에 연 데까지를 읽은 것으로 친다.
  function readPlaceAt(board: Board, now: number): ReadPlace {
    const place = readReadPlaces()[board];
    if (!place) return { readUntil: null, openedUntil: null, seenAt: now };
    const isRevisit = now - place.seenAt >= revisitGapMs;
    const readUntil = isRevisit ? place.openedUntil : place.readUntil;
    return { ...place, readUntil, seenAt: now };
  }
  function saveReadPlace(board: Board, place: ReadPlace): ReadPlaces {
    const next = { ...readReadPlaces(), [board]: place };
    storage.setItem(personalKeys.readPlaces, JSON.stringify(next));
    return next;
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
    readReadPlaces,
    // 목록을 볼 때마다 부른다.
    visitBoard(board: Board, now: number): ReadPlaces {
      return saveReadPlace(board, readPlaceAt(board, now));
    },
    // 켜 둔 탭으로 돌아와 목록이 갱신되기 전에 글부터 열 수 있어, 여기서도 재방문인지 먼저 본다.
    openUntil(board: Board, time: number, now: number): ReadPlaces {
      const place = readPlaceAt(board, now);
      // 아래쪽의 옛 글을 열었다고 이미 연 데보다 뒤로 물리지 않는다.
      const openedUntil = Math.max(place.openedUntil ?? time, time);
      return saveReadPlace(board, { ...place, openedUntil });
    },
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
