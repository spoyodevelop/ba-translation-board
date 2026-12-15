import styled from "@emotion/styled";
import { isMailOrderOpen } from "../../promo/mailOrder.ts";
import type { MailOrder } from "../../promo/mailOrder.ts";
import { colors } from "../theme";

function mailOrderLabel(order: MailOrder): string {
  if (!isMailOrderOpen(order, Date.now())) return "통판 마감";
  if (order.deadline === null) return "통판 중";
  const [, month, day] = order.deadline.split("-");
  return `통판 ~${Number(month)}.${Number(day)}`;
}

export function MailOrderBadge({ order }: { order: MailOrder }) {
  return <Badge $open={isMailOrderOpen(order, Date.now())}>{mailOrderLabel(order)}</Badge>;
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
