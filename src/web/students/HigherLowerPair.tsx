import styled from "@emotion/styled";
import type { Character } from "../../characters/characterList.ts";
import { CharacterThumb } from "../recap/CharacterThumb.tsx";
import { colors } from "../theme";

export type Contestant = { student: Character; count: number };

// 왼쪽 편수는 처음부터 보여 주고, 오른쪽 편수는 답한 뒤에 밝힌다.
export function HigherLowerPair({
  left,
  right,
  isAnswered,
}: {
  left: Contestant;
  right: Contestant;
  isAnswered: boolean;
}) {
  const winner = left.count > right.count ? left : right;
  return (
    <Pair>
      {[left, right].map((contestant) => {
        const { student, count } = contestant;
        const isShown = isAnswered || contestant === left;
        return (
          <Card key={student.id} $won={isAnswered && contestant === winner}>
            <CharacterThumb id={student.id} name={student.name} size={96} />
            <strong>{student.name}</strong>
            <Count>{isShown ? `${count.toLocaleString("ko-KR")}편` : "?"}</Count>
          </Card>
        );
      })}
    </Pair>
  );
}

const Pair = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
`;

const Card = styled.div<{ $won: boolean }>`
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 22px 10px 18px;
  border: 2px solid ${({ $won }) => ($won ? colors.accent : colors.borderSoft)};
  border-radius: 16px;
  background: ${({ $won }) => ($won ? colors.accentSurface : colors.surface)};
  color: ${colors.textStrong};
  word-break: keep-all;

  strong {
    margin-top: 6px;
    font-size: 18px;
  }
`;

const Count = styled.span`
  font-size: 22px;
  font-weight: 800;
`;
