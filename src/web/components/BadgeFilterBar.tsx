import styled from "@emotion/styled";
import type { Badge } from "../badges";
import { addressLink } from "../addressLink.ts";
import { searchForStudents } from "../boardAddress.ts";
import { colors } from "../theme";

type Props = {
  badge: Badge;
  onClear: () => void;
};

export function BadgeFilterBar({ badge, onClear }: Props) {
  return (
    <Bar>
      <span>
        <strong>{badge.name}</strong> 글만 보는 중
      </span>
      <Actions>
        {badge.kind === "character" && (
          <a {...addressLink(searchForStudents(badge.id))}>프로필 보기</a>
        )}
        <button type="button" onClick={onClear}>
          전체 보기
        </button>
      </Actions>
    </Bar>
  );
}

const Actions = styled.div`
  display: flex;
  flex: none;
  gap: 6px;
`;

const Bar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 24px;
  border-bottom: 1px solid ${colors.border};
  background: ${colors.surfaceRaised};
  color: ${colors.textMuted};
  font-size: 14px;

  strong {
    color: ${colors.textStrong};
  }
  a,
  button {
    padding: 6px 10px;
    border: 1px solid ${colors.border};
    border-radius: 6px;
    background: ${colors.button};
    color: ${colors.textStrong};
    font: inherit;
    text-decoration: none;
    cursor: pointer;
  }

  @media (max-width: 560px) {
    padding: 10px 16px;
  }
`;
