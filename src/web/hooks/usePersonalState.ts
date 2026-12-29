import { useEffect, useRef, useState } from "react";
import type { FavoriteArtist } from "../../promo/favoriteArtists.ts";
import { createPersonalStateStore, personalKeys } from "../personalState.ts";
import type { FollowedArtist, ReadPlaces } from "../personalState.ts";
import type { Board } from "../../shared/boards.ts";

export function usePersonalState() {
  const [visits, setVisits] = useState(new Set<string>());
  const currentVisits = useRef(visits);
  const [readPlaces, setReadPlaces] = useState<ReadPlaces>({});
  const [followedArtists, setFollowedArtists] = useState<FollowedArtist[]>([]);
  const [favoritePromoArtists, setFavoritePromoArtists] = useState<FavoriteArtist[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    function refresh() {
      const errors: string[] = [];
      try {
        const next = createPersonalStateStore(localStorage).readVisits();
        currentVisits.current = next;
        setVisits(next);
      } catch {
        errors.push("방문 기록을 불러오지 못했어요.");
      }
      try {
        setReadPlaces(createPersonalStateStore(localStorage).readReadPlaces());
      } catch {
        errors.push("읽은 위치를 불러오지 못했어요.");
      }
      try {
        setFollowedArtists(
          createPersonalStateStore(localStorage).readFollowedArtists(),
        );
      } catch {
        errors.push("팔로우한 작가를 불러오지 못했어요.");
      }
      try {
        setFavoritePromoArtists(
          createPersonalStateStore(localStorage).readFavoritePromoArtists(),
        );
      } catch {
        errors.push("관심 작가를 불러오지 못했어요.");
      }
      setError(errors.join(" ") || null);
    }
    refresh();
    const onStorage = (event: StorageEvent) => {
      if (
        event.storageArea === localStorage &&
        (event.key === null || Object.values(personalKeys).includes(event.key))
      )
        refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  function markVisited(id: string) {
    let next = new Set([...currentVisits.current, id]);
    try {
      next = createPersonalStateStore(localStorage).visit(id, next);
    } catch {
      setError(
        "방문 기록을 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.",
      );
    }
    currentVisits.current = next;
    setVisits(next);
  }
  function changeReadPlaces(
    change: (store: ReturnType<typeof createPersonalStateStore>) => ReadPlaces,
  ) {
    try {
      setReadPlaces(change(createPersonalStateStore(localStorage)));
    } catch {
      setError(
        "읽은 위치를 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.",
      );
    }
  }
  function readUntil(board: Board): number | null {
    return readPlaces[board]?.readUntil ?? null;
  }
  function visitBoard(board: Board) {
    changeReadPlaces((store) => store.visitBoard(board, Date.now()));
  }
  function openUntil(board: Board, time: number) {
    changeReadPlaces((store) => store.openUntil(board, time, Date.now()));
  }
  function changeFollow(change: (store: ReturnType<typeof createPersonalStateStore>) => FollowedArtist[]) {
    try {
      setFollowedArtists(change(createPersonalStateStore(localStorage)));
    } catch {
      setError(
        "팔로우를 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.",
      );
    }
  }
  function follow(artist: FollowedArtist) {
    changeFollow((store) => store.follow(artist));
  }
  function unfollow(key: string) {
    changeFollow((store) => store.unfollow(key));
  }
  function changeFavorites(
    change: (store: ReturnType<typeof createPersonalStateStore>) => FavoriteArtist[],
  ) {
    try {
      setFavoritePromoArtists(change(createPersonalStateStore(localStorage)));
    } catch {
      setError(
        "관심 작가를 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.",
      );
    }
  }
  function addFavoritePromoArtist(artist: FavoriteArtist) {
    changeFavorites((store) => store.addFavoritePromoArtist(artist));
  }
  function removeFavoritePromoArtist(artist: FavoriteArtist) {
    changeFavorites((store) => store.removeFavoritePromoArtist(artist));
  }
  return {
    visits,
    readUntil,
    visitBoard,
    openUntil,
    followedArtists,
    favoritePromoArtists,
    addFavoritePromoArtist,
    removeFavoritePromoArtist,
    markVisited,
    follow,
    unfollow,
    error,
  };
}
