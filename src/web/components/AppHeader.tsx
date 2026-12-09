import styled from "@emotion/styled";
import { colors } from "../theme";
import { feedbackFormUrl, takedownFormUrl } from "../config.ts";
import type { BoardConfig } from "../../shared/boards.ts";

export function AppHeader({
  board,
  onOpenRecap,
}: {
  board: BoardConfig;
  onOpenRecap: () => void;
}) {
  return (
    <header>
      <Eyebrow>{board.eyebrow}</Eyebrow>
      <Title>블루아카이브 {board.label} 탭 모아보기</Title>
      <HeaderActions>
        <RecapButton type="button" onClick={onOpenRecap}>
          ✦ 2026 연말 결산 보기
        </RecapButton>
        <FeedbackLink
          href={feedbackFormUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          피드백 보내기 ↗
        </FeedbackLink>
        <TakedownLink
          href={takedownFormUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          내 글 내리기 요청 ↗
        </TakedownLink>
      </HeaderActions>
    </header>
  );
}

const HeaderActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  margin-top: 12px;
`;

const RecapButton = styled.button`
  padding: 6px 13px;
  background: rgba(229, 193, 123, 0.13);
  color: #e5c17b;
  border: 1px solid rgba(229, 193, 123, 0.36);
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;

  &:hover {
    background: rgba(229, 193, 123, 0.22);
    border-color: #e5c17b;
  }

  &:focus-visible {
    outline: 2px solid #e5c17b;
    outline-offset: 2px;
  }
`;

const FeedbackLink = styled.a`
  display: inline-block;
  color: ${colors.accent};
  font-size: 16px;
  font-weight: 600;
  text-underline-offset: 4px;

  &:hover {
    color: ${colors.textStrong};
  }

  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 4px;
    border-radius: 2px;
  }
`;

// 대부분의 방문자에게는 필요 없는 링크라 피드백보다 눈에 덜 띄게 둔다.
const TakedownLink = styled.a`
  display: inline-block;
  color: ${colors.textMuted};
  font-size: 14px;
  text-underline-offset: 4px;

  &:hover {
    color: ${colors.text};
  }

  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 4px;
    border-radius: 2px;
  }
`;

const Eyebrow = styled.div`
  color: ${colors.accent};
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.16em;
`;

const Title = styled.h1`
  margin: 14px 0 10px;
  font-size: clamp(32px, 5vw, 48px);
  letter-spacing: -0.04em;
  // 좁은 화면에서 제목이 "모아보/기"처럼 낱말 중간에서 끊기지 않게 한다.
  word-break: keep-all;
  color: ${colors.textStrong};
`;
