import { useEffect } from "react";
import styled from "@emotion/styled";
import { characters } from "../../characters/characterList.ts";
import type { Post } from "../../shared/post.ts";
import { postRetentionMonths } from "../../shared/post.ts";
import type { Board } from "../../shared/boards.ts";
import { trackOpenStudentPost, trackViewStudent } from "../analytics.ts";
import type { BadgeCatalog } from "../badges.ts";
import {
  isAllStudentsFromSearch,
  isStudentQuizFromSearch,
  searchForAllStudents,
  searchForStudents,
  studentFromSearch,
} from "../boardAddress.ts";
import type { TabId } from "../boardAddress.ts";
import { AnalyticsNotice } from "../components/AnalyticsNotice";
import { AppHeader } from "../components/AppHeader";
import { BoardTabs } from "../components/BoardTabs";
import { Shell } from "../components/Shell";
import { useCanonicalSearch } from "../hooks/useCanonicalSearch.ts";
import type { usePersonalState } from "../hooks/usePersonalState";
import { colors } from "../theme";
import { AllStudents } from "./AllStudents";
import { StudentProfileView } from "./StudentProfileView";
import { StudentQuestion } from "./StudentQuestion";
import { StudentQuiz } from "./StudentQuiz";
import { storyRank } from "./studentStories.ts";
import { useStudentStories } from "./useStudentStories.ts";

export function StudentsPage({
  search,
  personal,
  badgeCatalog,
  onSelectTab,
  onOpenRecap,
}: {
  search: string;
  personal: ReturnType<typeof usePersonalState>;
  badgeCatalog: BadgeCatalog;
  onSelectTab: (tab: TabId) => void;
  onOpenRecap: () => void;
}) {
  const { stories, oldest, loading, hasError } = useStudentStories(badgeCatalog);
  // 없는 학생 주소면 첫 화면을 보여 준다.
  const studentId = studentFromSearch(search);
  const student = characters.find(({ id }) => id === studentId) ?? null;
  const showsAll = student === null && isAllStudentsFromSearch(search);
  const asksFirst = student === null && !showsAll;
  const asksQuiz = student !== null && isStudentQuizFromSearch(search);
  const showsProfile = student !== null && !asksQuiz;
  const shownId = student?.id;
  const shownName = student?.name;

  useEffect(() => {
    if (shownName) document.title = `${shownName} 번역·창작 모아보기 | 블루아카이브 학생 명부`;
    else document.title = "블루아카이브 학생 명부 | 번역·창작 모아보기";
  }, [shownName]);
  useEffect(() => {
    if (shownId && showsProfile) trackViewStudent({ studentId: shownId });
  }, [shownId, showsProfile]);
  let canonicalSearch = searchForStudents(shownId);
  if (showsAll) canonicalSearch = searchForAllStudents();
  useCanonicalSearch(canonicalSearch);

  function openPost(board: Board, post: Post) {
    trackOpenStudentPost({ board, source: post.source });
    personal.markVisited(post.id);
  }

  return (
    <Shell>
      <AppHeader
        eyebrow="BLUE ARCHIVE STUDENTS"
        title="블루아카이브 학생 명부"
        onOpenRecap={onOpenRecap}
      />
      <BoardTabs selected="students" onSelect={onSelectTab} />
      {personal.error && <p role="alert">{personal.error}</p>}
      {hasError && (
        <p role="alert">일부 글을 불러오지 못해 글 수가 실제보다 적을 수 있어요.</p>
      )}
      {asksFirst && <StudentQuestion stories={loading ? null : stories} />}
      {(showsAll || showsProfile) && (
        <Note>
          최근 {postRetentionMonths}개월의 번역·창작 글을 학생별로 모았어요. 제목에 나온 이름으로
          찾아서 빠지거나 잘못 들어간 글이 있을 수 있어요.
        </Note>
      )}
      {!asksFirst && loading && <p role="status">불러오는 중…</p>}
      {student && asksQuiz && !loading && (
        <StudentQuiz key={student.id} student={student} stories={stories} />
      )}
      {student && showsProfile && !loading && (
        <StudentProfileView
          key={student.id}
          student={student}
          stories={stories.get(student.id) ?? []}
          rank={storyRank(student.id, stories)}
          oldest={oldest}
          visitedPostIds={personal.visits}
          onOpenPost={openPost}
        />
      )}
      {showsAll && !loading && <AllStudents stories={stories} />}
      <AnalyticsNotice />
    </Shell>
  );
}

const Note = styled.p`
  margin: 16px 0 20px;
  color: ${colors.textMuted};
  font-size: 13px;
  line-height: 1.6;
  word-break: keep-all;
`;
