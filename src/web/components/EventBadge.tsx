import styled from "@emotion/styled";
import { daysUntilEvent, findEvent } from "../../promo/events.ts";
import type { EventMention } from "../../promo/events.ts";
import { colors } from "../theme";

export function eventCountdown(days: number | null): string {
  if (days === null) return "지난 행사";
  if (days === 0) return "진행 중";
  return `D-${days}`;
}

export function EventBadge({ mention }: { mention: EventMention }) {
  const event = findEvent(mention.eventId);
  if (!event) return null;
  const days = daysUntilEvent(event, Date.now());
  // 끝난 행사의 부스 번호는 찾아갈 수 없으니 보여 주지 않는다.
  const booth = days === null ? null : mention.booth;
  return (
    <Badge $past={days === null} title={event.name}>
      <Name>{event.shortName}</Name>
      <Detail>
        {booth && ` · ${booth}`}
        {days !== null && ` · ${eventCountdown(days)}`}
      </Detail>
    </Badge>
  );
}

const Badge = styled.span<{ $past: boolean }>`
  display: inline-flex;
  flex: none;
  box-sizing: border-box;
  max-width: 100%;
  padding: 2px 7px;
  border-radius: 999px;
  background: ${({ $past }) => ($past ? colors.button : colors.accentSurface)};
  color: ${({ $past }) => ($past ? colors.textMuted : colors.accentSurfaceText)};
  font-size: 11px;
  font-weight: 600;
  line-height: 1.5;
`;

// 카드가 좁으면 행사 이름만 줄인다. 부스 번호와 남은 날은 찾아갈 때 필요해 자르지 않는다.
const Name = styled.span`
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Detail = styled.span`
  flex: none;
  white-space: pre;
`;
