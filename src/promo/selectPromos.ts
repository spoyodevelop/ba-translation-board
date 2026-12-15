import type { ListedPost } from "../shared/post.ts";
import { judgeCreativePairs } from "../grouping/creativeMatch.ts";
import { promoAuthorKey } from "./types.ts";

// 통판은 글을 올리고 3주 가까이 받기도 한다(2026-12-16 확인). 마감일은 제목에 없어 넉넉하게 둔다.
const promoLifetimeMs = 30 * 24 * 60 * 60_000;

// 디시 기본 닉네임은 여러 사람이 함께 써서 작가에 연결할 수 없다.
const sharedNick = "ㅇㅇ";

const nickOf = (post: ListedPost) => (post.author ?? "").normalize("NFKC").trim().toLowerCase();

// 무엇이 홍보인지는 게시판 관리자가 분류로 관리하므로 제목으로 다시 거르지 않는다.
// 제목만 보면 농담처럼 쓴 통판 글이 빠진다(2026-12-16 확인).
// 같은 홍보를 양쪽에 올린 글을 묶고, 작가마다 가장 최근 홍보 하나만 남겨 최신순으로 돌려준다.
export function selectPromos(
  listed: ListedPost[],
  { limit, now }: { limit: number; now: number },
): ListedPost[][] {
  const posts = listed.filter(
    (post) =>
      post.author &&
      post.author.trim() !== sharedNick &&
      now - Date.parse(post.publishedAt) <= promoLifetimeMs,
  );
  const comparable = (post: ListedPost) => ({
    id: post.id,
    title: post.title,
    publishedAt: Date.parse(post.publishedAt),
  });
  const arcaPosts = posts.filter((post) => post.source === "arca");
  const pairs = posts
    .filter((post) => post.source === "dc")
    .flatMap((dc) =>
      arcaPosts.map((arca) => ({
        dc: comparable(dc),
        arca: comparable(arca),
        sameAuthor: nickOf(dc) === nickOf(arca),
      })),
    );
  const arcaIdByDcId = new Map(
    judgeCreativePairs(pairs)
      .filter((pair) => pair.verdict === "same")
      .map((pair) => [pair.dc.id, pair.arca.id]),
  );
  const pairedArcaIds = new Set(arcaIdByDcId.values());
  const byId = new Map(posts.map((post) => [post.id, post]));
  const groups = posts
    .filter((post) => !pairedArcaIds.has(post.id))
    .map((post) => {
      const arca = byId.get(arcaIdByDcId.get(post.id) ?? "");
      return arca ? [post, arca] : [post];
    });
  const newest = (group: ListedPost[]) =>
    Math.max(...group.map((post) => Date.parse(post.publishedAt)));
  groups.sort((a, b) => newest(b) - newest(a));

  const seenAuthors = new Set<string>();
  const selected: ListedPost[][] = [];
  for (const group of groups) {
    if (selected.length === limit) break;
    const keys = group.map((post) => promoAuthorKey(post.source, post.author!));
    const isOlderPromo = keys.some((key) => seenAuthors.has(key));
    for (const key of keys) seenAuthors.add(key);
    if (!isOlderPromo) selected.push(group);
  }
  return selected;
}
