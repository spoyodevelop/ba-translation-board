import { useMemo } from "react";
import type { BoardSnapshot } from "../../database/boardSnapshot.ts";
import { mergePostGroups } from "../../grouping/postGroups.ts";
import type { BadgeCatalog } from "../badges.ts";
import { groupPosts } from "../groupPosts.ts";
import { useTursoBoard } from "../hooks/useTursoBoard.ts";
import { storiesByStudent } from "./studentStories.ts";

function groupSnapshot(snapshot: BoardSnapshot, badgeCatalog: BadgeCatalog) {
  const posts = mergePostGroups(snapshot.posts, snapshot.automaticEdges);
  return groupPosts(posts, snapshot.artists, badgeCatalog);
}

// 목록은 최신순으로 오므로 마지막 글이 가장 오래됐다.
function oldestTime({ posts }: BoardSnapshot): number | null {
  if (posts.length === 0) return null;
  return Date.parse(posts[posts.length - 1].publishedAt);
}

// 명부 전용 API를 두지 않고 두 탭이 이미 쓰는 응답을 모은다. CDN 캐시를 함께 써 DB 읽기가 늘지 않고,
// 내린 글도 그 응답에서 빠져 있다.
export function useStudentStories(badgeCatalog: BadgeCatalog) {
  const translation = useTursoBoard("translation");
  const creative = useTursoBoard("creative");
  const translationGroups = useMemo(
    () => groupSnapshot(translation.snapshot, badgeCatalog),
    [translation.snapshot, badgeCatalog],
  );
  const creativeGroups = useMemo(
    () => groupSnapshot(creative.snapshot, badgeCatalog),
    [creative.snapshot, badgeCatalog],
  );
  const stories = useMemo(
    () => storiesByStudent({ translation: translationGroups, creative: creativeGroups }),
    [translationGroups, creativeGroups],
  );
  return {
    stories,
    oldest: {
      translation: oldestTime(translation.snapshot),
      creative: oldestTime(creative.snapshot),
    },
    loading: translation.loading || creative.loading,
    // 한쪽만 받아도 받은 만큼 보여 주되, 빠진 쪽이 있다고 알린다.
    hasError: translation.error !== null || creative.error !== null,
  };
}
