import styled from "@emotion/styled";
import { daysUntilEvent, upcomingEvents } from "../../promo/events.ts";
import type { DoujinEvent } from "../../promo/events.ts";
import { onLinkOpen } from "../linkOpen.ts";
import { colors } from "../theme";
import { eventCountdown } from "./EventBadge";

const visibleEventCount = 4;

const shortDate = (date: string) => {
  const [, month, day] = date.split("-");
  return `${Number(month)}.${Number(day)}`;
};

function EventSummary({ event, now }: { event: DoujinEvent; now: number }) {
  return (
    <>
      <b>{eventCountdown(daysUntilEvent(event, now))}</b>
      <strong>{event.name}</strong>
      <small>
        {shortDate(event.startDate)}~{shortDate(event.endDate)} · {event.place}
        {event.url && " ↗"}
      </small>
    </>
  );
}

export function UpcomingEvents({ onOpenEvent }: { onOpenEvent: (eventId: string) => void }) {
  const now = Date.now();
  const events = upcomingEvents(now).slice(0, visibleEventCount);
  if (events.length === 0) return null;
  return (
    <section aria-labelledby="upcoming-events-title">
      <Heading id="upcoming-events-title">다가오는 행사</Heading>
      <Events>
        {events.map((event) => (
          <li key={event.id}>
            {event.url ? (
              <a
                href={event.url}
                target="_blank"
                rel="noopener noreferrer"
                {...onLinkOpen(() => onOpenEvent(event.id))}
              >
                <EventSummary event={event} now={now} />
              </a>
            ) : (
              <div>
                <EventSummary event={event} now={now} />
              </div>
            )}
          </li>
        ))}
      </Events>
    </section>
  );
}

const Heading = styled.h2`
  margin: 0 0 10px;
  color: ${colors.textStrong};
  font-size: 16px;
`;

const Events = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 8px;
  margin: 0 0 28px;
  padding: 0;
  list-style: none;

  a,
  div {
    display: grid;
    gap: 2px;
    height: 100%;
    box-sizing: border-box;
    padding: 11px 13px;
    border: 1px solid ${colors.borderSoft};
    border-radius: 10px;
    background: ${colors.surface};
    color: ${colors.text};
    text-decoration: none;
  }
  a:hover {
    border-color: ${colors.accent};
  }
  b {
    color: ${colors.accent};
    font-size: 12px;
  }
  strong {
    font-size: 14px;
  }
  small {
    color: ${colors.textMuted};
    font-size: 12px;
  }
`;
