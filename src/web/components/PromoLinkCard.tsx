import styled from "@emotion/styled";
import type { MouseEvent } from "react";
import { promoOrder } from "../../promo/promoOrder.ts";
import type { Promo } from "../../promo/types.ts";
import { searchForPromo } from "../boardAddress.ts";
import { navigateSearch } from "../hooks/useAddressSearch.ts";
import { onLinkOpen } from "../linkOpen.ts";
import { colors } from "../theme";
import { EventBadge } from "./EventBadge";
import { OrderBadge } from "./OrderBadge";
import { PromoImage } from "./PromoImage";

// 창작 글 줄에 붙어 홍보 탭의 그 작가 카드로 보낸다. 글 제목보다 눈에 띄지 않게 한 줄 높이로 둔다.
export function PromoLinkCard({ promo, onOpen }: { promo: Promo; onOpen: () => void }) {
  const search = searchForPromo(promo.id);
  const linkOpen = onLinkOpen(onOpen);
  const order = promoOrder(promo, Date.now());
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    linkOpen.onClick();
    const opensElsewhere =
      event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0;
    if (opensElsewhere) return;
    event.preventDefault();
    navigateSearch(() => search);
  };
  return (
    <Card href={`/${search}`} onClick={open} onAuxClick={linkOpen.onAuxClick} title={promo.title}>
      <PromoImage src={promo.imageUrl} fallback="" />
      <b>동인 작품 팔아요!</b>
      {order && <OrderBadge order={order} />}
      {promo.event && <EventBadge mention={promo.event} />}
      <small>{promo.title}</small>
    </Card>
  );
}

const Card = styled.a`
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 9px;
  margin: 9px 0 0 22px;
  padding: 6px 10px 6px 6px;
  border: 1px solid ${colors.borderSoft};
  border-radius: 8px;
  color: ${colors.textMuted};
  font-size: 12px;
  text-decoration: none;

  img {
    width: 36px;
    height: 45px;
    flex: none;
    border-radius: 5px;
    object-fit: cover;
  }
  b {
    flex: none;
    color: ${colors.accent};
    font-weight: 600;
  }
  small {
    overflow: hidden;
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &:hover {
    border-color: ${colors.accent};
    color: ${colors.textStrong};
  }
`;
