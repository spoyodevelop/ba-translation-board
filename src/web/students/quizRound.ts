import type { Character } from "../../characters/characterList.ts";
import { pickRival } from "./studentStories.ts";
import type { StoriesByStudent } from "./studentStories.ts";

export type QuizRound = { studentId: string; rivalId: string; rivalFirst: boolean };

// 고른 학생이 늘 같은 자리에 있으면 자리로 답을 짐작하므로 순서도 섞는다.
export function nextQuizRound(
  studentId: string,
  stories: StoriesByStudent,
  previousRivalId: string | null,
): QuizRound | null {
  const rivalId = pickRival(studentId, stories, previousRivalId, Math.random);
  if (rivalId === null) return null;
  return { studentId, rivalId, rivalFirst: Math.random() < 0.5 };
}

export function quizVerdict(
  pair: Character[],
  countOf: (studentId: string) => number,
  chosenId: string,
): string {
  const most = Math.max(...pair.map(({ id }) => countOf(id)));
  if (countOf(chosenId) === most) return "정답이에요!";
  return "아쉬워요! 반대쪽이었어요.";
}
