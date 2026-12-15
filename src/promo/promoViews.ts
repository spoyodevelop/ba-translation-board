import { daysUntilEvent, upcomingEvents } from "./events.ts";
import type { DoujinEvent } from "./events.ts";
import { isMailOrderOpen } from "./mailOrder.ts";
import type { Promo } from "./types.ts";

// 홍보 탭에서 고를 수 있는 보기다. 고를 것이 없는 보기는 만들지 않는다.
export type PromoView = { id: string; label: string; promos: Promo[]; event: DoujinEvent | null };

const hasOpenMailOrder = (now: number) => (promo: Promo) =>
  promo.mailOrder !== null && isMailOrderOpen(promo.mailOrder, now);

// 마감이 가까운 순서다. 마감을 모르는 글은 올라온 순서 그대로 뒤에 둔다.
function byDeadline(a: Promo, b: Promo): number {
  const first = a.mailOrder?.deadline ?? "9999";
  const second = b.mailOrder?.deadline ?? "9999";
  return first.localeCompare(second);
}

// 아카와 디시에 제목을 다르게 올린 홍보도 판매 폼이 같으면 하나로 합친다. 먼저 나온 최근 글을 대표로 남긴다.
export function mergeSameForm(promos: Promo[]): Promo[] {
  const merged = new Map<string, Promo>();
  for (const promo of promos) {
    const key = promo.mailOrder?.formUrl ?? promo.id;
    const found = merged.get(key);
    if (!found) {
      merged.set(key, promo);
      continue;
    }
    merged.set(key, {
      ...found,
      links: [...found.links, ...promo.links],
      authorKeys: [...new Set([...found.authorKeys, ...promo.authorKeys])],
      imageUrl: found.imageUrl ?? promo.imageUrl,
      event: found.event ?? promo.event,
    });
  }
  return [...merged.values()];
}

// 한 작가의 글이 이어지면 같은 홍보가 줄마다 되풀이되므로, 한 페이지에서는 맨 위 글에만 붙인다.
export function promosShownOnce(promos: (Promo | null)[]): (Promo | null)[] {
  const shown = new Set<string>();
  return promos.map((promo) => {
    if (promo === null || shown.has(promo.id)) return null;
    shown.add(promo.id);
    return promo;
  });
}

// 행사장을 돌며 볼 수 있게 부스 번호 순서로 둔다. 번호를 모르는 부스는 뒤에 둔다.
function byBooth(a: Promo, b: Promo): number {
  const first = a.event?.booth ?? null;
  const second = b.event?.booth ?? null;
  if (first === null || second === null) return Number(first === null) - Number(second === null);
  return first.localeCompare(second);
}

export function promoViews(promos: Promo[], now: number): PromoView[] {
  const eventViews = upcomingEvents(now)
    .sort((a, b) => daysUntilEvent(a, now)! - daysUntilEvent(b, now)!)
    .map((event) => ({
      id: event.id,
      label: `${event.name} 부스`,
      promos: promos.filter((promo) => promo.event?.eventId === event.id).sort(byBooth),
      event,
    }));
  const views: PromoView[] = [
    { id: "mail-order", label: "통판 중", promos: promos.filter(hasOpenMailOrder(now)).sort(byDeadline), event: null },
    ...eventViews,
  ];
  return [
    { id: "all", label: "전체", promos, event: null },
    ...views.filter((view) => view.promos.length > 0),
  ];
}
