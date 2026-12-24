import styled from "@emotion/styled";
import type { Character } from "../../characters/characterList.ts";
import { CharacterThumb } from "../recap/CharacterThumb.tsx";
import { colors } from "../theme";

// 답을 고르기 전에는 편수를 가리고, 고른 뒤에는 많은 쪽을 밝힌다.
export function QuizPair({
  pair,
  countOf,
  chosenId,
  onChoose,
}: {
  pair: Character[];
  countOf: (studentId: string) => number;
  chosenId: string | null;
  onChoose: (studentId: string) => void;
}) {
  const isAnswered = chosenId !== null;
  const most = Math.max(...pair.map(({ id }) => countOf(id)));
  return (
    <Pair>
      {pair.map(({ id, name }) => (
        <Choice
          key={id}
          type="button"
          disabled={isAnswered}
          $won={isAnswered && countOf(id) === most}
          aria-pressed={chosenId === id}
          onClick={() => onChoose(id)}
        >
          <CharacterThumb id={id} name={name} size={96} />
          <strong>{name}</strong>
          <span>{isAnswered ? `${countOf(id).toLocaleString("ko-KR")}편` : "?"}</span>
        </Choice>
      ))}
    </Pair>
  );
}

const Pair = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
`;

const Choice = styled.button<{ $won: boolean }>`
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 22px 10px 18px;
  border: 2px solid ${({ $won }) => ($won ? colors.accent : colors.borderSoft)};
  border-radius: 16px;
  background: ${({ $won }) => ($won ? colors.accentSurface : colors.surface)};
  color: ${colors.textStrong};
  font: inherit;
  cursor: pointer;
  word-break: keep-all;

  strong {
    margin-top: 6px;
    font-size: 18px;
  }
  span:last-child {
    font-size: 22px;
    font-weight: 800;
  }
  &:disabled {
    cursor: default;
  }
  &:hover:not(:disabled) {
    border-color: ${colors.accent};
    background: ${colors.surfaceRaised};
  }
  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
  }
`;
