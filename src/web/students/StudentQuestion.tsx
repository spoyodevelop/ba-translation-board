import { useMemo, useState } from "react";
import styled from "@emotion/styled";
import { characters } from "../../characters/characterList.ts";
import { postRetentionMonths } from "../../shared/post.ts";
import { addressLink } from "../addressLink.ts";
import { searchForAllStudents, searchForStudentQuiz } from "../boardAddress.ts";
import { navigateSearch } from "../hooks/useAddressSearch.ts";
import { colors } from "../theme";
import { StudentCards } from "./StudentCards";
import { certainMatch, findStudents, sortByStories } from "./studentStories.ts";
import type { StoriesByStudent } from "./studentStories.ts";

// 한 글자만 적어도 수십 명이 걸린다. 더 적으면 좁혀지므로 많이 나온 학생부터 이만큼만 보여 준다.
const maxMatches = 12;

// 처음부터 학생을 늘어놓으면 질문이 묻힌다. 이름을 적기 전에는 질문만 보여 준다.
export function StudentQuestion({ stories }: { stories: StoriesByStudent | null }) {
  const [query, setQuery] = useState("");
  const isAsking = query.trim() === "";
  const matches = useMemo(() => {
    if (isAsking) return [];
    const found = findStudents(characters, query);
    const sorted = sortByStories(found, stories ?? new Map());
    const certain = certainMatch(sorted, query);
    if (certain === null) return sorted;
    return [certain, ...sorted.filter((student) => student !== certain)];
  }, [isAsking, query, stories]);

  function openCertainMatch() {
    const certain = certainMatch(matches, query);
    if (certain === null) return;
    navigateSearch(() => searchForStudentQuiz(certain.id));
    window.scrollTo({ top: 0 });
  }

  return (
    <>
      <Ask
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          openCertainMatch();
        }}
      >
        <label htmlFor="student-search">누구 글이 궁금하세요?</label>
        <p>이름을 적으면 최근 {postRetentionMonths}개월 인기 글이랑 통계를 보여줘요.</p>
        <Search
          id="student-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
          placeholder="학생 이름 입력"
        />
      </Ask>
      {isAsking && (
        <Browse>
          <a {...addressLink(searchForAllStudents())}>전체 학생 목록 보기</a>
        </Browse>
      )}
      {!isAsking && matches.length === 0 && (
        <NotFound role="status">
          못 찾았어요. 별명 말고 이름으로 찾아보세요.
        </NotFound>
      )}
      {matches.length > 0 && (
        // 편수를 적으면 다음 화면의 퀴즈 답이 드러난다.
        <StudentCards
          students={matches.slice(0, maxMatches)}
          stories={null}
          searchFor={searchForStudentQuiz}
        />
      )}
    </>
  );
}

const Ask = styled.form`
  max-width: 480px;
  margin: 64px auto 24px;
  text-align: center;

  label {
    color: ${colors.textStrong};
    font-size: clamp(28px, 7vw, 40px);
    font-weight: 800;
    letter-spacing: -0.03em;
    word-break: keep-all;
  }
  p {
    margin: 12px 0 24px;
    color: ${colors.textMuted};
    font-size: 15px;
    line-height: 1.6;
    word-break: keep-all;
  }

  @media (max-width: 560px) {
    margin-top: 44px;
  }
`;

const Search = styled.input`
  box-sizing: border-box;
  width: 100%;
  padding: 14px 16px;
  border: 1px solid ${colors.border};
  border-radius: 10px;
  background: ${colors.surface};
  color: ${colors.textStrong};
  /* 16px보다 작으면 iOS가 입력할 때 화면을 확대한다. */
  font: inherit;
  font-size: 18px;
  text-align: center;

  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 1px;
  }
`;

const Browse = styled.p`
  margin: 0 0 72px;
  text-align: center;

  a {
    display: inline-block;
    padding: 10px 20px;
    border: 1px solid ${colors.border};
    border-radius: 999px;
    color: ${colors.text};
    font-size: 15px;
    font-weight: 600;
    text-decoration: none;
  }
  a:hover {
    border-color: ${colors.accent};
    color: ${colors.textStrong};
  }
  a:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
  }
`;

const NotFound = styled.p`
  margin: 0 0 72px;
  color: ${colors.textMuted};
  text-align: center;
`;
