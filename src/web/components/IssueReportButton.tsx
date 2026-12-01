import { useEffect, useState } from "react";
import styled from "@emotion/styled";
import { colors } from "../theme";
import { feedbackFormUrl } from "../config.ts";
import { issueReasons } from "../analytics.ts";
import type { IssueReason } from "../analytics.ts";
import { createReportButtonVisibility } from "../reportButtonVisibility.ts";

const reasonLabels: Record<IssueReason, string> = {
  wrong_group: "글이 잘못 묶였어요",
  wrong_badge: "캐릭터 뱃지가 틀려요",
  missing_post: "있어야 할 글이 없거나 늦게 떠요",
  other: "그 외 불편한 사항이 있어요",
};

// 고른 이유마다 폼에 무엇을 적어 주면 고칠 수 있는지 다르다. 할 일을 구체적으로 적어 폼에 쓸모 있는 내용이 오게 한다.
const followUps: Record<IssueReason, { ask: string; link: string }> = {
  wrong_group: {
    ask: "어떤 글이 잘못 묶였는지 알려 주시면 바로 고쳐 볼게요.",
    link: "잘못 묶인 글 알려 주기",
  },
  wrong_badge: {
    ask: "어느 글에 엉뚱한 뱃지가 붙었는지 알려 주시면 바로 고쳐 볼게요.",
    link: "틀린 뱃지 알려 주기",
  },
  missing_post: {
    ask: "빠진 글의 주소를 알려 주시면 왜 빠졌는지 찾아볼게요.",
    link: "빠진 글 주소 알려 주기",
  },
  other: {
    ask: "어떤 점이 불편했는지 편하게 적어 주세요. 빠짐없이 다 읽어요.",
    link: "불편한 점 적어 주기",
  },
};

// 저장소를 못 쓰는 브라우저(사생활 보호 모드 등)에서도 버튼은 보이고, 가리기는 이번 방문 동안만 듣는다.
function readHidden() {
  try {
    return createReportButtonVisibility(localStorage, Date.now).isHidden();
  } catch {
    return false;
  }
}

function saveHidden() {
  try {
    createReportButtonVisibility(localStorage, Date.now).hideForSevenDays();
  } catch {
    // 저장하지 못해도 지금 화면에서는 가린다.
  }
}

type Phase = { kind: "closed" } | { kind: "picking" } | { kind: "sent"; reason: IssueReason };
const closed: Phase = { kind: "closed" };

// 숨긴 직후에는 버튼 자리에 안내를 잠깐 띄운다. 모바일에는 마우스를 올려 보는 안내가 없어,
// 버튼이 언제 돌아오는지와 그동안 어디로 알리면 되는지를 여기서 알려 준다.
type Visibility = "shown" | "hiddenNotice" | "gone";
const hiddenNoticeDuration = 5000;

export function IssueReportButton({ onReport }: { onReport: (reason: IssueReason) => void }) {
  const [visibility, setVisibility] = useState<Visibility>(() => (readHidden() ? "gone" : "shown"));
  const [phase, setPhase] = useState<Phase>(closed);
  const isOpen = phase.kind !== "closed";
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPhase(closed);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);
  useEffect(() => {
    if (visibility !== "hiddenNotice") return;
    const timer = window.setTimeout(() => setVisibility("gone"), hiddenNoticeDuration);
    return () => window.clearTimeout(timer);
  }, [visibility]);
  if (visibility === "gone") return null;
  if (visibility === "hiddenNotice")
    return (
      <Dock>
        <Notice role="status">
          7일 동안 숨겨 둘게요. 혹시 하실 말씀이 있으면{" "}
          <a href={feedbackFormUrl} target="_blank" rel="noopener noreferrer">
            피드백 보내기
          </a>
          로 알려 주세요.
        </Notice>
      </Dock>
    );

  function report(reason: IssueReason) {
    onReport(reason);
    setPhase({ kind: "sent", reason });
  }
  function hide() {
    saveHidden();
    setPhase(closed);
    setVisibility("hiddenNotice");
  }

  return (
    <Dock>
      {phase.kind === "picking" && (
        <Panel id="issue-report-panel" aria-label="어떤 점이 불편했나요?">
          <PanelTitle>어떤 점이 불편했나요?</PanelTitle>
          <ReasonList>
            {issueReasons.map((reason) => (
              <li key={reason}>
                <ReasonButton type="button" onClick={() => report(reason)}>
                  {reasonLabels[reason]}
                </ReasonButton>
              </li>
            ))}
          </ReasonList>
        </Panel>
      )}
      {phase.kind === "sent" && (
        <Panel id="issue-report-panel" role="status">
          <PanelTitle>알려 주셔서 정말 고마워요!</PanelTitle>
          <PanelText>
            이런 제보 하나하나가 사이트를 고치는 데 큰 힘이 돼요.{" "}
            {followUps[phase.reason].ask}
          </PanelText>
          <FormLink href={feedbackFormUrl} target="_blank" rel="noopener noreferrer">
            {followUps[phase.reason].link} ↗
          </FormLink>
        </Panel>
      )}
      <Pill>
        <OpenButton
          type="button"
          aria-expanded={isOpen}
          aria-controls="issue-report-panel"
          onClick={() => setPhase(isOpen ? closed : { kind: "picking" })}
        >
          {isOpen ? "닫기" : "불편한 점이 있나요?"}
        </OpenButton>
        <HideButton
          type="button"
          aria-label="불편 신고 버튼을 7일 동안 숨기기"
          title="7일 동안 숨기기"
          onClick={hide}
        >
          {/* 글꼴의 × 글자는 기준선 아래로 처져 옆 글자와 높이가 어긋난다. 상자 가운데에 그린다. */}
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M1 1l8 8M9 1l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </HideButton>
      </Pill>
    </Dock>
  );
}

const Dock = styled.div`
  position: fixed;
  right: max(16px, env(safe-area-inset-right));
  bottom: calc(16px + env(safe-area-inset-bottom));
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  font-size: 13px;
`;

const Panel = styled.section`
  width: min(260px, calc(100vw - 32px));
  padding: 12px;
  border: 1px solid ${colors.border};
  border-radius: 10px;
  background: ${colors.surfaceRaised};
  color: ${colors.text};
  box-shadow: 0 6px 24px rgb(0 0 0 / 0.4);
  // 좁은 패널에서 "알려 주/시면"처럼 낱말 중간에서 끊기지 않게 한다.
  word-break: keep-all;

  a {
    color: ${colors.accent};
    font-weight: 600;
  }
`;

const Notice = styled.p`
  width: min(280px, calc(100vw - 32px));
  margin: 0;
  padding: 10px 14px;
  border: 1px solid ${colors.border};
  border-radius: 10px;
  background: ${colors.surfaceRaised};
  color: ${colors.text};
  box-shadow: 0 6px 24px rgb(0 0 0 / 0.4);
  line-height: 1.6;
  word-break: keep-all;

  a {
    color: ${colors.accent};
    font-weight: 600;
  }
`;

const PanelTitle = styled.p`
  margin: 0 0 8px;
  color: ${colors.textStrong};
  font-weight: 700;
`;

const PanelText = styled.p`
  margin: 0;
  line-height: 1.6;
`;

const FormLink = styled.a`
  display: inline-block;
  margin-top: 8px;
  text-underline-offset: 3px;
`;

const ReasonList = styled.ul`
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const ReasonButton = styled.button`
  width: 100%;
  padding: 8px 10px;
  border: 1px solid ${colors.border};
  border-radius: 7px;
  background: ${colors.button};
  color: ${colors.text};
  cursor: pointer;
  font: inherit;
  text-align: left;

  &:hover {
    background: ${colors.buttonHover};
  }
`;

const Pill = styled.div`
  display: flex;
  overflow: hidden;
  border: 1px solid ${colors.border};
  border-radius: 999px;
  background: ${colors.button};
  box-shadow: 0 4px 16px rgb(0 0 0 / 0.35);
`;

const PillButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  border: 0;
  background: transparent;
  color: ${colors.text};
  cursor: pointer;
  font: inherit;

  &:hover {
    background: ${colors.buttonHover};
  }

  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: -2px;
  }
`;

const OpenButton = styled(PillButton)`
  padding: 0 12px 0 16px;
  font-weight: 600;
  line-height: 1;
`;

// 손가락으로 누를 수 있게 폭을 넉넉히 둔다. 오른쪽 끝이 둥글게 깎여 보이는 만큼 아이콘을 살짝 안쪽으로 민다.
const HideButton = styled(PillButton)`
  width: 38px;
  padding: 0 2px 0 0;
  border-left: 1px solid ${colors.borderSoft};
  color: ${colors.textMuted};
`;
