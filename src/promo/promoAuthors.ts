import type { GroupEdge } from "../grouping/postGroups.ts";
import type { Post } from "../shared/post.ts";
import { promoAuthorKey } from "./types.ts";
import type { PromoLink } from "./types.ts";

// 홍보를 한 사이트에만 올린 작가도 반대 사이트의 창작 글과 잇는다.
// 닉네임만 같으면 다른 사람일 수 있어, 같은 작품을 양쪽에 올린 적이 있는 닉네임만 같은 사람으로 본다.
export function createPromoAuthorResolver(posts: Post[], creativePairs: GroupEdge[]) {
  const byId = new Map(posts.map((post) => [post.id, post]));
  const otherSiteKey = new Map<string, string>();
  for (const pair of creativePairs) {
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
  return (links: PromoLink[]): string[] => {
    const keys = new Set<string>();
    for (const link of links) {
      const key = promoAuthorKey(link.source, link.author);
      keys.add(key);
      const other = otherSiteKey.get(key);
      if (other) keys.add(other);
    }
    return [...keys];
  };
}
