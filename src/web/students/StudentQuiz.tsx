import { useState } from "react";
import styled from "@emotion/styled";
import { characters } from "../../characters/characterList.ts";
import type { Character } from "../../characters/characterList.ts";
import { postRetentionMonths } from "../../shared/post.ts";
import { addressLink } from "../addressLink.ts";
import { searchForStudents } from "../boardAddress.ts";
import { colors } from "../theme";
import { QuizActions, QuizFrame } from "./QuizLayout";
import { QuizPair } from "./QuizPair";
import { nextQuizRound, quizVerdict } from "./quizRound.ts";
import type { StoriesByStudent } from "./studentStories.ts";

export function StudentQuiz({
  student,
  stories,
}: {
  student: Character;
  stories: StoriesByStudent;
}) {
  // 목록이 5분마다 새로 와도 풀던 문제가 바뀌지 않게 처음 뽑은 상대를 붙잡아 둔다.
  const [round, setRound] = useState(() => nextQuizRound(student.id, stories, null));
  const [chosenId, setChosenId] = useState<string | null>(null);
  const profileLink = addressLink(searchForStudents(student.id));
  const rival = characters.find(({ id }) => id === round?.rivalId);

  if (round === null || rival === undefined) {
    return (
      <QuizFrame>
        <h2>최근 글 제목에서는 아직 못 찾았어요.</h2>
        <QuizActions>
          <a {...profileLink}>{student.name} 프로필 보기 →</a>
        </QuizActions>
      </QuizFrame>
    );
  }

  const countOf = (id: string) => stories.get(id)?.length ?? 0;
  const pair = round.rivalFirst ? [rival, student] : [student, rival];
  const isAnswered = chosenId !== null;
  let guide = `최근 ${postRetentionMonths}개월 동안 올라온 번역·창작 글로 세요.`;
  if (chosenId !== null) guide = quizVerdict(pair, countOf, chosenId);

  function askAgain(previousRivalId: string) {
    setRound(nextQuizRound(student.id, stories, previousRivalId));
    setChosenId(null);
  }

  return (
    <QuizFrame>
      <h2>누구 글이 더 많을까요?</h2>
      <p role="status">{guide}</p>
      <QuizPair pair={pair} countOf={countOf} chosenId={chosenId} onChoose={setChosenId} />
      <QuizActions>
        {isAnswered && (
          <>
            <a {...profileLink}>{student.name} 프로필 보기 →</a>
            <button type="button" onClick={() => askAgain(rival.id)}>
              한 문제 더
            </button>
          </>
        )}
        {!isAnswered && <Skip {...profileLink}>건너뛰기</Skip>}
      </QuizActions>
    </QuizFrame>
  );
}

const Skip = styled.a`
  && {
    border-color: transparent;
    color: ${colors.textMuted};
    font-weight: 500;
  }
`;
