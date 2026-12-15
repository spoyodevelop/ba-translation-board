import type { ListedPost } from "../shared/post.ts";
import type { MailOrder } from "./mailOrder.ts";
import type { PromoFacts } from "./readPromo.ts";
import { selectPromos } from "./selectPromos.ts";
import type { Promo } from "./types.ts";

// 카드 하나로 보여 줄 글끼리 묶는다. 같은 홍보를 양쪽에 올린 글과, 제목이 달라도 판매 폼이 같은 글이 한 카드다.
// 최근 카드가 먼저 오고, 묶음의 첫 글이 카드를 대표한다.
export function groupPromoCards<T extends ListedPost & { mailOrder: MailOrder | null }>(
  posts: T[],
): T[][] {
  const cards: T[][] = [];
  const cardByForm = new Map<string, T[]>();
  for (const group of selectPromos(posts)) {
    const forms = group.flatMap((post) => post.mailOrder?.formUrl ?? []);
    const found = forms.map((form) => cardByForm.get(form)).find((card) => card !== undefined);
    const card = found ?? [];
    card.push(...group);
    if (!found) cards.push(card);
    for (const form of forms) cardByForm.set(form, card);
  }
  return cards;
}

export type PromoPost = ListedPost & PromoFacts & { imageUrl: string | null };

// 카드 하나를 화면에 보여 줄 홍보 한 건으로 만든다. 첫 글에 없는 정보는 함께 묶인 글에서 채운다.
export function createPromos(posts: PromoPost[]): Promo[] {
  return groupPromoCards(posts).map((card) => {
    const { id, title } = card[0];
    // 카드는 가장 최근 글의 시각으로 늘어선다. 보여 주는 시각도 같아야 순서가 어긋나 보이지 않는다.
    const [publishedAt] = card
      .map((post) => post.publishedAt)
      .sort((a, b) => Date.parse(b) - Date.parse(a));
    return {
      id,
      title,
      publishedAt,
      links: card.map((post) => ({
        source: post.source,
        author: post.author!,
        title: post.title,
        url: post.url,
      })),
      imageUrl: card.find((post) => post.imageUrl)?.imageUrl ?? null,
      event: card.find((post) => post.event)?.event ?? null,
      mailOrder: card.find((post) => post.mailOrder)?.mailOrder ?? null,
    };
  });
}
