import type { GroupEdge } from "../grouping/postGroups.ts";
import type { Post } from "../shared/post.ts";
import { promoAuthorKey } from "./types.ts";
import type { Promo } from "./types.ts";

// 홍보를 한 사이트에만 올린 작가도 반대 사이트의 창작 글과 잇는다.
// 닉네임만 같으면 다른 사람일 수 있어, 같은 작품을 양쪽에 올린 적이 있는 닉네임만 같은 사람으로 본다.
function sameAuthorKeys(posts: Post[], pairs: GroupEdge[]): Map<string, string> {
  const byId = new Map(posts.map((post) => [post.id, post]));
  const otherSiteKey = new Map<string, string>();
  for (const pair of pairs) {
    const first = byId.get(pair.firstId);
    const second = byId.get(pair.secondId);
    if (!first?.author || !second?.author || first.source === second.source) continue;
    const firstKey = promoAuthorKey(first.source, first.author);
    const secondKey = promoAuthorKey(second.source, second.author);
    const sameNick = firstKey === promoAuthorKey(first.source, second.author);
    if (!sameNick) continue;
    otherSiteKey.set(firstKey, secondKey);
    otherSiteKey.set(secondKey, firstKey);
  }
  return otherSiteKey;
}

// 창작 글 묶음에서 그 작가의 홍보를 찾는 함수를 만든다.
// DB에서 이으면 조회마다 창작 글을 모두 읽어야 해서, 브라우저가 이미 받은 창작 목록으로 잇는다.
export function createPromoFinder(
  promos: Promo[],
  creative: { posts: Post[]; automaticEdges: GroupEdge[] },
): (posts: Post[]) => Promo | null {
  if (promos.length === 0) return () => null;
  const otherSiteKey = sameAuthorKeys(creative.posts, creative.automaticEdges);
  const byAuthor = new Map<string, Promo>();
  // 직접 홍보를 올린 작성자가 먼저다. 반대 사이트로 이은 홍보가 그 자리를 빼앗지 않게 나중에 채운다.
  const own = promos.flatMap((promo) =>
    promo.links.map((link) => ({ key: promoAuthorKey(link.source, link.author), promo })),
  );
  const linked = own.flatMap(({ key, promo }) => {
    const other = otherSiteKey.get(key);
    return other ? [{ key: other, promo }] : [];
  });
  for (const { key, promo } of [...own, ...linked])
    if (!byAuthor.has(key)) byAuthor.set(key, promo);
  return (posts) => {
    for (const post of posts) {
      const promo = post.author && byAuthor.get(promoAuthorKey(post.source, post.author));
      if (promo) return promo;
    }
    return null;
  };
}
