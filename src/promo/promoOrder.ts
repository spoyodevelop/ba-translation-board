import { daysUntilEvent, findEvent } from "./events.ts";
import { isMailOrderOpen } from "./mailOrder.ts";
import type { Promo } from "./types.ts";

// 선입금은 행사 전에 받아 현장에서 건네고, 통판은 택배로 보낸다. 같은 판매 폼을 쓰므로 폼 주소로는 구분되지 않는다.
export type PromoOrder = {
  kind: "pre-order" | "mail-order";
  formUrl: string;
  deadline: string | null;
  isOpen: boolean;
};

function isEventOver(promo: Promo, now: number): boolean {
  const event = promo.event && findEvent(promo.event.eventId);
  return event ? daysUntilEvent(event, now) === null : false;
}

// 행사 전 글이라도 통판 예약일 수 있어, 제목에 선입금이라고 적은 홍보만 선입금으로 본다.
export function promoOrder(promo: Promo, now: number): PromoOrder | null {
  if (promo.mailOrder === null) return null;
  const { formUrl, deadline } = promo.mailOrder;
  const mentions = (word: string) => promo.links.some((link) => link.title.includes(word));
  const eventOver = isEventOver(promo, now);
  // 선입금 폼을 행사 뒤에 통판으로 이어 쓰기도 한다. 통판이라고 적은 글이 함께 있을 때만 그렇게 본다.
  const becameMailOrder = eventOver && mentions("통판");
  const isPreOrder = mentions("선입금") && !becameMailOrder;
  const isOpen = isMailOrderOpen(promo.mailOrder, now) && !(isPreOrder && eventOver);
  return { kind: isPreOrder ? "pre-order" : "mail-order", formUrl, deadline, isOpen };
}
