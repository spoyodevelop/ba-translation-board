import { useEffect, useRef } from "react";
import styled from "@emotion/styled";
import { isMailOrderOpen } from "../../promo/mailOrder.ts";
import type { Promo } from "../../promo/types.ts";
import type { Source } from "../../shared/post.ts";
import type { OpenedPromo, PromoLinkKind } from "../analytics.ts";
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
  isFavorite,
  onToggleFavorite,
  onOpenPromo,
}: {
  promos: Promo[];
  selectedId: string | null;
  isFavorite: (promo: Promo) => boolean;
  onToggleFavorite: (promo: Promo) => void;
  onOpenPromo: (opened: OpenedPromo) => void;
}) {
  const selectedRef = useRef<HTMLLIElement>(null);
  // 목록이 바뀔 때도 움직이면 ☆를 누를 때마다 화면이 튄다. 보기를 바꾸면 이 컴포넌트를 새로 만든다.
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "center" });
  }, [selectedId]);
  return (
      <Cards>
        {promos.map((promo, index) => {
          const countOpen = (link: PromoLinkKind, source: Source) =>
            onLinkOpen(() => onOpenPromo({ link, source, position: index + 1 }));
          const favorite = isFavorite(promo);
          return (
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
                {...countOpen("cover", promo.links[0].source)}
              >
                <PromoImage src={promo.imageUrl} fallback={promo.links[0].author} />
              </Cover>
              <FavoriteButton
                type="button"
                aria-pressed={favorite}
                aria-label={`${promo.links[0].author} 관심 작가`}
                title={favorite ? "관심 작가 해제" : "관심 작가로 추가"}
                onClick={() => onToggleFavorite(promo)}
              >
                {favorite ? "★" : "☆"}
              </FavoriteButton>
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
                    {...countOpen("order_form", promo.links[0].source)}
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
                    {...countOpen("post", link.source)}
                  >
                    {sources[link.source].label} ↗
                  </a>
                ))}
              </Links>
            </li>
          );
        })}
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
    position: relative;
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

// 표지 링크 안에 버튼을 넣을 수 없어 형제로 두고 표지 위에 겹친다.
const FavoriteButton = styled.button`
  position: absolute;
  top: 6px;
  right: 6px;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(17, 18, 19, 0.72);
  color: ${colors.textStrong};
  font-size: 18px;
  line-height: 1;
  cursor: pointer;

  &[aria-pressed="true"] {
    color: #e5c17b;
  }
  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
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
