import { useMemo, useState } from "react";
import styled from "@emotion/styled";
import { promoViews } from "../../promo/promoViews.ts";
import type { Promo } from "../../promo/types.ts";
import { colors } from "../theme";
import { PromoGrid } from "./PromoGrid";

export function PromoBoard({
  promos,
  selectedId,
}: {
  promos: Promo[];
  selectedId: string | null;
}) {
  const [viewId, setViewId] = useState("all");
  const views = useMemo(() => promoViews(promos, Date.now()), [promos]);
  const view = views.find((candidate) => candidate.id === viewId) ?? views[0];
  return (
    <>
      <Views role="group" aria-label="홍보 골라 보기">
        {views.map((candidate) => (
          <button
            key={candidate.id}
            type="button"
            aria-pressed={candidate === view}
            onClick={() => setViewId(candidate.id)}
          >
            {candidate.label} <span>{candidate.promos.length}</span>
          </button>
        ))}
      </Views>
      <Notice>
        행사·통판 정보는 글에서 자동으로 읽어 틀릴 수 있어요. 방문하거나 주문하기 전에 원문을
        확인해 주세요.
      </Notice>
      <PromoGrid promos={view.promos} selectedId={selectedId} />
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
