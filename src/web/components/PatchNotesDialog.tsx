import styled from "@emotion/styled";
import { useEffect, useRef } from "react";
import { patchNotes } from "../patchNotes.ts";
import { colors } from "../theme";

// 구형 브라우저에서도 열리도록 <dialog> 대신 직접 그린 창을 쓴다.
export function PatchNotesDialog({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  // 열릴 때 한 번만 포커스를 옮긴다. onClose가 바뀔 때마다 옮기면 다시 그려질 때 포커스를 빼앗는다.
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <Backdrop onClick={onClose}>
      <Panel
        role="dialog"
        aria-modal="true"
        aria-labelledby="patch-notes-title"
        onClick={(event) => event.stopPropagation()}
      >
        <PanelHeader>
          <h2 id="patch-notes-title">패치노트</h2>
          <CloseButton ref={closeRef} type="button" aria-label="닫기" onClick={onClose}>
            ✕
          </CloseButton>
        </PanelHeader>
        <Notes>
          {patchNotes.map((note) => (
            <li key={note.date}>
              <time dateTime={note.date}>{note.date.replace(/-/g, ". ")}</time>
              {note.changes.length > 0 && <ChangeList changes={note.changes} />}
              {note.feedbackChanges && (
                <FeedbackSection>
                  <h3>유저 피드백</h3>
                  <ChangeList changes={note.feedbackChanges} />
                </FeedbackSection>
              )}
            </li>
          ))}
        </Notes>
      </Panel>
    </Backdrop>
  );
}

function ChangeList({ changes }: { changes: string[] }) {
  return (
    <ul>
      {changes.map((change) => (
        <li key={change}>{change}</li>
      ))}
    </ul>
  );
}

const FeedbackSection = styled.section`
  margin-top: 14px;

  h3 {
    margin: 0;
    color: ${colors.textMuted};
    font-size: 12px;
    font-weight: 700;
  }
`;

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgb(0 0 0 / 0.6);
`;

const Panel = styled.section`
  display: flex;
  flex-direction: column;
  width: min(520px, 100%);
  max-height: min(640px, 100%);
  border: 1px solid ${colors.border};
  border-radius: 16px;
  background: ${colors.surface};
  box-shadow: 0 18px 48px rgb(0 0 0 / 0.4);
`;

const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid ${colors.border};

  h2 {
    margin: 0;
    color: ${colors.textStrong};
    font-size: 18px;
  }
`;

const CloseButton = styled.button`
  width: 32px;
  height: 32px;
  border: 1px solid ${colors.border};
  border-radius: 7px;
  background: ${colors.button};
  color: ${colors.text};
  cursor: pointer;

  &:hover {
    background: ${colors.buttonHover};
  }

  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
  }
`;

const Notes = styled.ol`
  margin: 0;
  padding: 8px 20px 20px;
  overflow-y: auto;
  list-style: none;

  > li {
    padding: 14px 0;
    border-bottom: 1px solid ${colors.borderSoft};
  }
  > li:last-of-type {
    border-bottom: 0;
  }
  time {
    color: ${colors.accent};
    font-size: 13px;
    font-weight: 700;
  }
  ul {
    margin: 8px 0 0;
    padding-left: 18px;
    color: ${colors.text};
    font-size: 14px;
    line-height: 1.7;
    word-break: keep-all;
  }
`;
