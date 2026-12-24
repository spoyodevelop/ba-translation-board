import styled from "@emotion/styled";
import type { MouseEvent } from "react";
import { boardConfigs } from "../../shared/boards.ts";
import { searchForTab } from "../boardAddress.ts";
import type { TabId } from "../boardAddress.ts";
import { QuizStand } from "../students/QuizStand";
import { colors } from "../theme";

const tabs: { id: TabId; label: string }[] = [
  ...Object.values(boardConfigs).map((config) => ({ id: config.board, label: config.label })),
  { id: "promo", label: "홍보" },
  { id: "students", label: "학생" },
];

// 새 탭으로 열기와 링크 복사가 되도록 탭을 링크로 둔다. 같은 창에서 누르면 다시 불러오지 않고 바꾼다.
export function BoardTabs({
  selected,
  onSelect,
}: {
  // 퀴즈처럼 어느 탭에도 속하지 않는 화면은 null이다.
  selected: TabId | null;
  onSelect: (tab: TabId) => void;
}) {
  return (
    <Row aria-label="게시판 탭">
      <Tabs>
        {tabs.map((tab) => {
          const isSelected = tab.id === selected;
          const href = `/${searchForTab("", tab.id)}`;
          const select = (event: MouseEvent<HTMLAnchorElement>) => {
            const opensElsewhere =
              event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0;
            if (opensElsewhere) return;
            event.preventDefault();
            onSelect(tab.id);
          };
          return (
            <Tab
              key={tab.id}
              href={href}
              onClick={select}
              aria-current={isSelected ? "page" : undefined}
              $selected={isSelected}
            >
              {tab.label}
            </Tab>
          );
        })}
      </Tabs>
      <QuizStand isOpen={selected === null} />
    </Row>
  );
}

const Row = styled.nav`
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 20px;
`;

const Tabs = styled.div`
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid ${colors.border};
  border-radius: 12px;
  background: ${colors.surface};

  @media (max-width: 480px) {
    flex: 1;
  }
`;

const Tab = styled.a<{ $selected: boolean }>`
  min-width: 72px;
  padding: 8px 16px;
  border-radius: 8px;
  background: ${({ $selected }) => ($selected ? colors.accentSurface : "transparent")};
  color: ${({ $selected }) => ($selected ? colors.accentSurfaceText : colors.textMuted)};
  font-size: 15px;
  font-weight: ${({ $selected }) => ($selected ? 700 : 500)};
  text-align: center;
  text-decoration: none;

  /* 휴대폰에서는 탭 네 개와 퀴즈가 한 줄에 들어가도록 폭을 똑같이 나눈다. */
  @media (max-width: 480px) {
    flex: 1;
    min-width: 0;
    padding: 8px 4px;
  }

  &:hover {
    color: ${colors.textStrong};
  }

  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
  }
`;
