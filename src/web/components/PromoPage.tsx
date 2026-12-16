import { useEffect, useMemo } from "react";
import styled from "@emotion/styled";
import { createFavoriteCheck, promoArtist } from "../../promo/favoriteArtists.ts";
import type { Promo } from "../../promo/types.ts";
import {
  trackFavoritePromoArtist,
  trackOpenDoujinEvent,
  trackOpenPromo,
  trackPromoFilter,
} from "../analytics.ts";
import { promoFromSearch, searchForPromo } from "../boardAddress.ts";
import type { TabId } from "../boardAddress.ts";
import { useCanonicalSearch } from "../hooks/useCanonicalSearch.ts";
import type { usePersonalState } from "../hooks/usePersonalState";
import { usePromos } from "../hooks/usePromos.ts";
import { colors } from "../theme";
import { AnalyticsNotice } from "./AnalyticsNotice";
import { AppHeader } from "./AppHeader";
import { BoardTabs } from "./BoardTabs";
import { PromoBoard } from "./PromoBoard";
import { Shell } from "./Shell";
import { UpcomingEvents } from "./UpcomingEvents";

export function PromoPage({
  search,
  personal,
  onSelectTab,
  onOpenRecap,
}: {
  search: string;
  personal: ReturnType<typeof usePersonalState>;
  onSelectTab: (tab: TabId) => void;
  onOpenRecap: () => void;
}) {
  const { state, promos } = usePromos(true);
  useEffect(() => {
    document.title = "블루아카이브 홍보 모아보기 | 블루아카이브 홍보 탭";
  }, []);
  useCanonicalSearch(searchForPromo());
  const isFavorite = useMemo(
    () => createFavoriteCheck(personal.favoritePromoArtists),
    [personal.favoritePromoArtists],
  );
  function toggleFavorite(promo: Promo) {
    if (isFavorite(promo)) {
      personal.removeFavoritePromoArtist(promoArtist(promo));
      trackFavoritePromoArtist({ action: "remove" });
      return;
    }
    personal.addFavoritePromoArtist(promoArtist(promo));
    trackFavoritePromoArtist({ action: "add" });
  }
  return (
    <Shell>
      <AppHeader
        eyebrow="BLUE ARCHIVE PROMOTIONS"
        title="동인 작품 팔아요!"
        onOpenRecap={onOpenRecap}
      />
      <BoardTabs selected="promo" onSelect={onSelectTab} />
      <Intro>
        아카라이브 학만동과 디시인사이드 홍보 말머리의 소식이에요. 작가마다 최근 글 하나를 보여
        줘요.
      </Intro>
      <UpcomingEvents onOpenEvent={(eventId) => trackOpenDoujinEvent({ eventId })} />
      {personal.error && <p role="alert">{personal.error}</p>}
      {state === "loading" && <p role="status">불러오는 중…</p>}
      {state === "error" && <p role="alert">홍보를 불러오지 못했어요. 잠시 후 다시 접속해 주세요.</p>}
      {state === "ready" && promos.length === 0 && <p>아직 모아둔 홍보가 없어요.</p>}
      {promos.length > 0 && (
        <PromoBoard
          promos={promos}
          selectedId={promoFromSearch(search)}
          isFavorite={isFavorite}
          onToggleFavorite={toggleFavorite}
          onSelectView={trackPromoFilter}
          onOpenPromo={trackOpenPromo}
        />
      )}
      <AnalyticsNotice />
    </Shell>
  );
}

const Intro = styled.p`
  margin: 24px 0 20px;
  color: ${colors.textMuted};
  font-size: 13px;
  line-height: 1.6;
`;
