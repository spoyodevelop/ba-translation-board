import { useEffect, useRef } from "react";
import styled from "@emotion/styled";
import { isMailOrderOpen } from "../../promo/mailOrder.ts";
import type { Promo } from "../../promo/types.ts";
import type { OpenedPromo } from "../analytics.ts";
import { sources } from "../config";
import { formatPostTime } from "../format";
import { onLinkOpen } from "../linkOpen.ts";
import { colors } from "../theme";
import { EventBadge } from "./EventBadge";
import { MailOrderBadge } from "./MailOrderBadge";
import { PromoImage } from "./PromoImage";

export function PromoGrid({
  promos,
  selectedId,
  onOpenPromo,
}: {
  promos: Promo[];
  selectedId: string | null;
  onOpenPromo: (opened: OpenedPromo) => void;
}) {
  const selectedRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "center" });
  }, [promos, selectedId]);
  return (
      <Cards>
        {promos.map((promo, index) => (
          <li
            key={promo.id}
            ref={promo.id === selectedId ? selectedRef : undefined}
            aria-current={promo.id === selectedId ? "true" : undefined}
          >
            <Cover
              href={promo.links[0].url}
              target="_blank"
              rel="noopener noreferrer"
              title={promo.title}
              aria-label={promo.title}
              {...onLinkOpen(() =>
                onOpenPromo({
                  link: "cover",
                  source: promo.links[0].source,
                  position: index + 1,
                }),
              )}
            >
              <PromoImage src={promo.imageUrl} fallback={promo.links[0].author} />
            </Cover>
            <BadgeRow>
              {promo.mailOrder && <MailOrderBadge order={promo.mailOrder} />}
              {promo.event && <EventBadge mention={promo.event} />}
            </BadgeRow>
            <Title>{promo.title}</Title>
            <Author>
              {promo.links[0].author} · {formatPostTime(promo.publishedAt)}
            </Author>
            <Links>
              {promo.mailOrder && isMailOrderOpen(promo.mailOrder, Date.now()) && (
                <a
                  href={promo.mailOrder.formUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  {...onLinkOpen(() =>
                    onOpenPromo({
                      link: "order_form",
                      source: promo.links[0].source,
                      position: index + 1,
                    }),
                  )}
                >
                  <b>위치폼 ↗</b>
                </a>
              )}
              {promo.links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  {...onLinkOpen(() =>
                    onOpenPromo({ link: "post", source: link.source, position: index + 1 }),
                  )}
                >
                  {sources[link.source].label} ↗
                </a>
              ))}
            </Links>
          </li>
        ))}
      </Cards>
  );
}

const Cards = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
  gap: 22px 14px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    min-width: 0;
  }
  li[aria-current] {
    border-radius: 10px;
    outline: 2px solid ${colors.accent};
    outline-offset: 5px;
  }
`;

const Cover = styled.a`
  display: grid;
  overflow: hidden;
  aspect-ratio: 4 / 5;
  place-items: center;
  border: 1px solid ${colors.borderSoft};
  border-radius: 10px;
  background: ${colors.surfaceRaised};
  color: ${colors.textMuted};
  font-size: 13px;
  text-decoration: none;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  &:hover {
    border-color: ${colors.accent};
  }
`;

const BadgeRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 8px;
`;

const Title = styled.p`
  display: -webkit-box;
  overflow: hidden;
  margin: 8px 0 2px;
  color: ${colors.text};
  font-size: 13px;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
`;

const Author = styled.p`
  overflow: hidden;
  margin: 0 0 4px;
  color: ${colors.textMuted};
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 2px 8px;

  a {
    color: ${colors.accent};
    font-size: 11px;
    text-decoration: none;
  }
  b {
    color: #e5c17b;
  }
  a:hover {
    text-decoration: underline;
  }
`;
