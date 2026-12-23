import styled from "@emotion/styled";
import type { PromoOrder } from "../../promo/promoOrder.ts";
import { colors } from "../theme";

const kindLabels: Record<PromoOrder["kind"], string> = {
  "pre-order": "선입금",
  "mail-order": "통판",
};

function orderLabel(order: PromoOrder): string {
  const kind = kindLabels[order.kind];
  if (!order.isOpen) return `${kind} 마감`;
  if (order.deadline === null) return `${kind} 중`;
  const [, month, day] = order.deadline.split("-");
  return `${kind} ~${Number(month)}.${Number(day)}`;
}

export function OrderBadge({ order }: { order: PromoOrder }) {
  return <Badge $open={order.isOpen}>{orderLabel(order)}</Badge>;
}

// 결산 버튼과 같은 노란색으로 행사 뱃지와 구분한다.
const Badge = styled.span<{ $open: boolean }>`
  display: inline-block;
  flex: none;
  padding: 2px 7px;
  border-radius: 999px;
  background: ${({ $open }) => ($open ? "rgba(229, 193, 123, 0.16)" : colors.button)};
  color: ${({ $open }) => ($open ? "#e5c17b" : colors.textMuted)};
  font-size: 11px;
  font-weight: 600;
  line-height: 1.5;
`;
