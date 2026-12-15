import type { MailOrder } from "./mailOrder.ts";

// 통판은 글을 올리고 3주 가까이 받기도 한다(2026-12-16 확인). 마감일을 모르는 글이 많아 넉넉하게 둔다.
const promoLifetimeMs = 30 * 24 * 60 * 60_000;

// 이 시각부터 홍보를 내린다. 통판 마감이 더 늦으면 마감일(한국 날짜)이 끝날 때까지 둔다.
export function promoExpiresAt(publishedAt: string, mailOrder: MailOrder | null): number {
  const lifetimeEnd = Date.parse(publishedAt) + promoLifetimeMs;
  if (!mailOrder?.deadline) return lifetimeEnd;
  const deadlineEnd = Date.parse(`${mailOrder.deadline}T00:00:00+09:00`) + 24 * 60 * 60_000;
  return Math.max(lifetimeEnd, deadlineEnd);
}

export function isPromoShown(promo: { hidden: boolean; expiresAt: number }, now: number): boolean {
  return !promo.hidden && promo.expiresAt > now;
}
