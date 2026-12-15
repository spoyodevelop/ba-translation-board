import type { ListedPost } from "../shared/post.ts";
import type { MailOrder } from "./mailOrder.ts";
import { selectPromos } from "./selectPromos.ts";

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
