import styled from "@emotion/styled";
import { useState } from "react";
import { colors } from "../theme";
import { feedbackFormUrl, takedownFormUrl } from "../config.ts";
import type { BoardConfig } from "../../shared/boards.ts";
import { PatchNotesDialog } from "./PatchNotesDialog";

export function AppHeader({
  board,
  onOpenRecap,
}: {
  board: BoardConfig;
  onOpenRecap: () => void;
}) {
  const [patchNotesOpen, setPatchNotesOpen] = useState(false);

  return (
    <header>
      <Eyebrow>{board.eyebrow}</Eyebrow>
      <Title>블루아카이브 {board.label} 탭 모아보기</Title>
      <HeaderActions>
        <RecapButton type="button" onClick={onOpenRecap}>
          ✦ 2026 연말 결산 보기
        </RecapButton>
        <HeaderChip
          $tone="accent"
          href={feedbackFormUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          피드백 보내기 ↗
        </HeaderChip>
        <HeaderChip
          as="button"
          type="button"
          $tone="normal"
          onClick={() => setPatchNotesOpen(true)}
        >
          <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M4 1.75h5.5L13 5.25v9H4zM9.5 1.75v3.5H13M6.5 8.5h4M6.5 11h4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
          패치노트
        </HeaderChip>
        <HeaderChip
          $tone="muted"
          href={takedownFormUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          내 글 내리기 요청 ↗
        </HeaderChip>
      </HeaderActions>
      {patchNotesOpen && <PatchNotesDialog onClose={() => setPatchNotesOpen(false)} />}
    </header>
  );
}

const HeaderActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
`;

const RecapButton = styled.button`
  padding: 6px 13px;
  background: rgba(229, 193, 123, 0.13);
  color: #e5c17b;
  border: 1px solid rgba(229, 193, 123, 0.36);
  border-radius: 999px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  line-height: normal;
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

// 결산 버튼과 같은 알약 모양으로 맞추고, 중요도는 색(글자·테두리·배경)으로만 나눈다.
// 피드백은 눈에 띄게, 내 글 내리기 요청은 대부분의 방문자에게 필요 없어 흐리게 둔다.
const chipTones = {
  accent: {
    color: colors.accentSurfaceText,
    border: "rgba(128, 169, 149, 0.5)",
    background: "rgba(128, 169, 149, 0.12)",
  },
  normal: { color: colors.text, border: colors.border, background: "none" },
  muted: { color: colors.textMuted, border: colors.borderSoft, background: "none" },
};

const HeaderChip = styled.a<{ $tone: keyof typeof chipTones }>`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 13px;
  border: 1px solid ${({ $tone }) => chipTones[$tone].border};
  border-radius: 999px;
  background: ${({ $tone }) => chipTones[$tone].background};
  color: ${({ $tone }) => chipTones[$tone].color};
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: normal;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;

  &:hover {
    background: ${colors.button};
    color: ${colors.textStrong};
  }

  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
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
