import { useState } from "react";
import styled from "@emotion/styled";
import { characters } from "../../characters/characterList.ts";
import { postRetentionMonths } from "../../shared/post.ts";
import { addressLink } from "../addressLink.ts";
import { searchForStudents } from "../boardAddress.ts";
import { colors } from "../theme";
import { HigherLowerPair } from "./HigherLowerPair";
import { nextRound, startRound } from "./higherLowerRound.ts";
import type { HigherLowerRound } from "./higherLowerRound.ts";
import { QuizActions, QuizFrame } from "./QuizLayout";
import { addCorrect, readBest, saveBest, startScore } from "./quizScore.ts";
import type { QuizScore } from "./quizScore.ts";
import { StoryItem } from "./StoryItem";
import type { OpenStoryPost } from "./StoryItem";
import type { StoriesByStudent } from "./studentStories.ts";

function loadBest(): number {
  try {
    return readBest(localStorage);
  } catch {
    return 0;
  }
}

function keepBest(best: number) {
  try {
    saveBest(localStorage, best);
  } catch {
    // 저장하지 못해도 지금 화면에서는 최고 기록을 보여 준다.
  }
}

type Guess = "more" | "fewer";

function resultText(isCorrect: boolean, { streak, isNewBest }: QuizScore): string {
  if (isCorrect) return "정답이에요!";
  if (isNewBest) return `새 최고 기록이에요! ${streak}문제 연속으로 맞혔어요.`;
  if (streak > 0) return `아쉬워요! ${streak}문제까지 연속으로 맞혔어요.`;
  return "아쉬워요! 다시 도전해 보세요.";
}

export function RandomQuiz({
  stories,
  visitedPostIds,
  onOpenPost,
}: {
  stories: StoriesByStudent;
  visitedPostIds: Set<string>;
  onOpenPost: OpenStoryPost;
}) {
  const source = { stories, random: Math.random };
  // 목록이 5분마다 새로 와도 풀던 문제가 바뀌지 않게 뽑은 문제를 붙잡아 둔다.
  const [round, setRound] = useState(() => startRound(source, []));
  const [guess, setGuess] = useState<Guess | null>(null);
  const [score, setScore] = useState(() => startScore(loadBest()));

  function ask(next: HigherLowerRound | null) {
    setRound(next);
    setGuess(null);
  }

  // 틀린 뒤에도 몇 문제를 맞혔는지 보이도록 점수는 다시 시작할 때 지운다.
  function restart() {
    setScore(startScore(score.best));
    ask(startRound(source, round?.deck ?? []));
  }

  const left = characters.find(({ id }) => id === round?.leftId);
  const right = characters.find(({ id }) => id === round?.rightId);
  if (!round || !left || !right) {
    return (
      <QuizFrame>
        <h2>지금은 낼 문제가 없어요.</h2>
        <QuizActions>
          <button type="button" onClick={restart}>
            다시 해 보기
          </button>
        </QuizActions>
      </QuizFrame>
    );
  }

  const leftCount = stories.get(left.id)?.length ?? 0;
  const rightStories = stories.get(right.id) ?? [];
  const rightCount = rightStories.length;
  // 왼쪽 학생은 바로 앞 문제에서 이미 보여 줬으므로 새로 나온 오른쪽 학생의 창작물을 고른다.
  // 이야기는 최신순으로 온다.
  const [latest] = rightStories;
  const answer: Guess = rightCount > leftCount ? "more" : "fewer";
  const isAnswered = guess !== null;
  const isCorrect = guess === answer;
  let guide = "디시·아카에 올라온 창작물만 셌어요.";
  if (isAnswered) guide = resultText(isCorrect, score);

  function choose(next: Guess) {
    setGuess(next);
    if (next !== answer) return;
    const nextScore = addCorrect(score);
    setScore(nextScore);
    keepBest(nextScore.best);
  }

  const currentRound = round;
  function advance() {
    if (isCorrect) ask(nextRound(currentRound, source, score.streak));
    else restart();
  }

  return (
    <QuizFrame>
      <Period>최근 {postRetentionMonths}달</Period>
      <h2>
        {right.name} 창작물은
        <br />
        {left.name}보다 많았을까요?
      </h2>
      <p role="status">{guide}</p>
      <Score>
        <span>
          연속 정답 <strong>{score.streak}</strong>
        </span>
        <span>
          최고 기록 <strong>{score.best}</strong>
        </span>
      </Score>
      <HigherLowerPair
        left={{ student: left, count: leftCount }}
        right={{ student: right, count: rightCount }}
        isAnswered={isAnswered}
      />
      <Answers>
        {!isAnswered && (
          <>
            <button type="button" onClick={() => choose("more")}>
              ▲ 더 많았어요
            </button>
            <button type="button" onClick={() => choose("fewer")}>
              ▼ 더 적었어요
            </button>
          </>
        )}
        {isAnswered && (
          <button type="button" onClick={advance}>
            {isCorrect ? "다음 문제" : "다시 도전"}
          </button>
        )}
      </Answers>
      {isAnswered && latest && (
        <Latest>
          <h3>가장 최근에 올라온 {right.name} 창작물</h3>
          <StoryItem story={latest} visitedPostIds={visitedPostIds} onOpenPost={onOpenPost} />
        </Latest>
      )}
      <QuizActions>
        <a {...addressLink(searchForStudents())}>내 최애 학생 찾아보기 →</a>
      </QuizActions>
    </QuizFrame>
  );
}

const Period = styled.div`
  display: inline-block;
  margin-bottom: 12px;
  padding: 5px 14px;
  border-radius: 999px;
  background: ${colors.accentSurface};
  color: ${colors.accentSurfaceText};
  font-size: 15px;
  font-weight: 800;
`;

/* 답하기 전후의 버튼이 같은 자리와 높이를 써야 연달아 풀 때 화면이 흔들리지 않는다. */
const Answers = styled.div`
  display: flex;
  gap: 12px;
  margin-top: 12px;

  button {
    flex: 1;
    padding: 14px 8px;
    border: 1px solid ${colors.accent};
    border-radius: 12px;
    background: ${colors.accentSurface};
    color: ${colors.accentSurfaceText};
    font: inherit;
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
  }
  button:hover {
    color: ${colors.textStrong};
  }
  button:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
  }
`;

/* 제목 길이에 따라 높이가 달라지므로 다음 문제 버튼보다 아래에 둔다. */
const Latest = styled.div`
  overflow: hidden;
  margin-top: 20px;
  border: 1px solid ${colors.borderSoft};
  border-radius: 12px;
  background: ${colors.surface};
  text-align: left;

  h3 {
    margin: 0;
    padding: 12px 16px 0;
    color: ${colors.textMuted};
    font-size: 13px;
    font-weight: 600;
  }
  > :last-child {
    border-bottom: 0;
  }
`;

const Score = styled.div`
  display: flex;
  justify-content: center;
  gap: 20px;
  margin: 0 0 16px;
  color: ${colors.textMuted};
  font-size: 14px;

  strong {
    margin-left: 4px;
    color: ${colors.textStrong};
    font-size: 20px;
    font-variant-numeric: tabular-nums;
  }
`;
