import { useMemo } from "react";
import styled from "@emotion/styled";
import { characters } from "../../characters/characterList.ts";
import { schoolDisplayName } from "../../recap/schools.ts";
import { searchForStudents } from "../boardAddress.ts";
import { SchoolEmblem } from "../recap/SchoolEmblem.tsx";
import { colors } from "../theme";
import { StudentCards } from "./StudentCards";
import { groupBySchool } from "./studentStories.ts";
import type { StoriesByStudent } from "./studentStories.ts";

export function AllStudents({ stories }: { stories: StoriesByStudent }) {
  const schools = useMemo(() => groupBySchool(characters, stories), [stories]);
  return (
    <>
      {schools.map((school) => (
        <section key={school.id} aria-labelledby={`school-${school.id}`}>
          <SchoolName id={`school-${school.id}`}>
            <SchoolEmblem id={school.id} size={22} />
            {schoolDisplayName(school.id)}
          </SchoolName>
          <StudentCards
            students={school.students}
            stories={stories}
            searchFor={searchForStudents}
          />
        </section>
      ))}
    </>
  );
}

const SchoolName = styled.h2`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 28px 0 10px;
  color: ${colors.textStrong};
  font-size: 16px;
`;
