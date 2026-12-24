import { withSubjectParticle } from "./particles.ts";

type Counted = { name: string; count: number };

export function quizVerdict(isCorrect: boolean, a: Counted, b: Counted): string {
  const winner = a.count > b.count ? a : b;
  const gap = Math.abs(a.count - b.count).toLocaleString("ko-KR");
  const result = isCorrect ? "맞았어요!" : "틀렸어요.";
  return `${result} ${withSubjectParticle(winner.name)} ${gap}편 더 많았어요.`;
}
