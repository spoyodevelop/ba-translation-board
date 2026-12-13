import styled from "@emotion/styled";
import type { ReactNode } from "react";
import type { PageMove } from "../analytics.ts";
import { colors } from "../theme";

type Props = {
  currentPage: number;
  totalPages: number;
  bottom?: boolean;
  // 어느 버튼으로 옮겼는지도 함께 알린다.
  onPageChange: (page: number, move: PageMove) => void;
  // 페이지 이동 줄에 함께 둘 조작(날짜로 이동 등)이다.
  children?: ReactNode;
};

// 화살표 기호(« ‹)는 글꼴마다 굵기와 위치가 달라 선 아이콘으로 직접 그린다.
const chevronPaths = {
  first: "M8 3 3 8l5 5M13 3 8 8l5 5",
  previous: "M10 3 5 8l5 5",
  next: "M6 3l5 5-5 5",
  last: "M3 3l5 5-5 5M8 3l5 5-5 5",
};

export function Pagination({
  currentPage,
  totalPages,
  bottom,
  onPageChange,
  children,
}: Props) {
  const isFirstPage = currentPage === 1;
  const isLastPage = currentPage === totalPages;

  return (
    <Navigation $bottom={bottom} aria-label="게시물 페이지">
      <PageButton
        label="첫 페이지"
        path={chevronPaths.first}
        disabled={isFirstPage}
        onClick={() => onPageChange(1, "first")}
      />
      <PageButton
        label="이전 페이지"
        path={chevronPaths.previous}
        disabled={isFirstPage}
        onClick={() => onPageChange(currentPage - 1, "previous")}
      />
      <PageStatus aria-live="polite">
        {currentPage} / {totalPages} 페이지
      </PageStatus>
      <PageButton
        label="다음 페이지"
        path={chevronPaths.next}
        disabled={isLastPage}
        onClick={() => onPageChange(currentPage + 1, "next")}
      />
      <PageButton
        label="마지막 페이지"
        path={chevronPaths.last}
        disabled={isLastPage}
        onClick={() => onPageChange(totalPages, "last")}
      />
      {children}
    </Navigation>
  );
}

type PageButtonProps = {
  label: string;
  path: string;
  disabled: boolean;
  onClick: () => void;
};

// 아이콘만 보이므로 화면낭독기와 마우스 툴팁에 쓸 이름을 label로 반드시 받는다.
function PageButton({ label, path, disabled, onClick }: PageButtonProps) {
  return (
    <IconButton
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </IconButton>
  );
}

const Navigation = styled.nav<{ $bottom?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px 6px;
  padding: 12px 16px;
  border-bottom: ${({ $bottom }) =>
    $bottom ? 0 : `1px solid ${colors.borderSoft}`};
  border-top: ${({ $bottom }) =>
    $bottom ? `1px solid ${colors.borderSoft}` : 0};
  color: ${colors.textMuted};
  font-size: 13px;
`;

const IconButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid ${colors.border};
  border-radius: 7px;
  background: ${colors.button};
  color: ${colors.text};
  cursor: pointer;

  &:disabled {
    color: ${colors.disabled};
    background: ${colors.surface};
    cursor: default;
  }

  &:not(:disabled):hover {
    background: ${colors.buttonHover};
  }
`;

// 버튼 묶음 사이에서 현재 페이지 표시가 붙어 보이지 않게 여백을 둔다.
const PageStatus = styled.span`
  margin: 0 10px;
  white-space: nowrap;
`;
