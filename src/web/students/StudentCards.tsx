import styled from "@emotion/styled";
import type { Character } from "../../characters/characterList.ts";
import { addressLink } from "../addressLink.ts";
import { CharacterThumb } from "../recap/CharacterThumb.tsx";
import { colors } from "../theme";
import type { StoriesByStudent } from "./studentStories.ts";

// stories가 null이면 편수를 적지 않는다.
export function StudentCards({
  students,
  stories,
  searchFor,
}: {
  students: Character[];
  stories: StoriesByStudent | null;
  searchFor: (studentId: string) => string;
}) {
  return (
    <Students>
      {students.map((student) => {
        const count = stories?.get(student.id)?.length ?? 0;
        return (
          <li key={student.id}>
            <StudentLink
              {...addressLink(searchFor(student.id))}
              $empty={stories !== null && count === 0}
            >
              <CharacterThumb id={student.id} name={student.name} size={56} />
              <strong>{student.name}</strong>
              {stories && <small>{count.toLocaleString("ko-KR")}편</small>}
            </StudentLink>
          </li>
        );
      })}
    </Students>
  );
}

const Students = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const StudentLink = styled.a<{ $empty: boolean }>`
  display: grid;
  justify-items: center;
  gap: 3px;
  height: 100%;
  box-sizing: border-box;
  padding: 12px 6px 10px;
  border: 1px solid ${colors.borderSoft};
  border-radius: 12px;
  background: ${colors.surface};
  color: ${({ $empty }) => ($empty ? colors.textMuted : colors.textStrong)};
  text-align: center;
  text-decoration: none;
  word-break: keep-all;

  strong {
    margin-top: 4px;
    font-size: 14px;
  }
  small {
    color: ${colors.textMuted};
    font-size: 12px;
  }
  &:hover {
    border-color: ${colors.accent};
    background: ${colors.surfaceRaised};
  }
  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
  }
`;
