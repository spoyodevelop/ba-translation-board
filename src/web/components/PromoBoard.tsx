import { useMemo, useState } from "react";
import styled from "@emotion/styled";
import { promoViews } from "../../promo/promoViews.ts";
import type { PromoView } from "../../promo/promoViews.ts";
import type { Promo } from "../../promo/types.ts";
import type { OpenPromoEvent, PromoFilterEvent } from "../analytics.ts";
import { colors } from "../theme";
import { PromoGrid } from "./PromoGrid";

export function PromoBoard({
  promos,
  selectedId,
  isFavorite,
  onToggleFavorite,
  onSelectView,
  onOpenPromo,
}: {
  promos: Promo[];
  selectedId: string | null;
  isFavorite: (promo: Promo) => boolean;
  onToggleFavorite: (promo: Promo) => void;
  onSelectView: (event: PromoFilterEvent) => void;
  onOpenPromo: (event: OpenPromoEvent) => void;
}) {
  const [viewId, setViewId] = useState("all");
  const views = useMemo(
    () => promoViews(promos, Date.now(), isFavorite),
    [promos, isFavorite],
  );
  const view = views.find((candidate) => candidate.id === viewId) ?? views[0];
  // 마지막 관심 작가를 해제하면 보기가 사라진다. 고른 값이 남으면 다음에 ☆를 누를 때 그 보기로 튄다.
  if (view.id !== viewId) setViewId(view.id);
  function selectView(next: PromoView) {
    if (next === view) return;
    setViewId(next.id);
    onSelectView({ view: next.id, promoCount: next.promos.length });
  }
  return (
    <>
      <Views role="group" aria-label="홍보 골라 보기">
        {views.map((candidate) => (
          <button
            key={candidate.id}
            type="button"
            aria-pressed={candidate === view}
            onClick={() => selectView(candidate)}
          >
            {candidate.label} <span>{candidate.promos.length}</span>
          </button>
        ))}
      </Views>
      <Notice>
        행사·주문 정보는 글에서 자동으로 읽어 틀릴 수 있어요. 방문하거나 주문하기 전에 원문을
        확인해 주세요.
      </Notice>
      <PromoGrid
        key={view.id}
        promos={view.promos}
        selectedId={selectedId}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onOpenPromo={(opened) => onOpenPromo({ ...opened, view: view.id })}
      />
    </>
  );
}

const Views = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  button {
    padding: 7px 13px;
    border: 1px solid ${colors.border};
    border-radius: 999px;
    background: transparent;
    color: ${colors.textMuted};
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  button[aria-pressed="true"] {
    border-color: ${colors.accent};
    background: ${colors.accentSurface};
    color: ${colors.accentSurfaceText};
  }
  span {
    font-weight: 500;
    opacity: 0.75;
  }
`;

const Notice = styled.p`
  margin: 10px 0 18px;
  color: ${colors.textMuted};
  font-size: 12px;
  line-height: 1.6;
`;
