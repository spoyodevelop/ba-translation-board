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
