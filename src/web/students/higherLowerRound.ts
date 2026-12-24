import type { StoriesByStudent } from "./studentStories.ts";

// 편수가 보이는 왼쪽 학생보다 오른쪽 학생의 글이 더 많은지 적은지 맞힌다.
export type HigherLowerRound = {
  leftId: string;
  rightId: string;
  // 아직 나오지 않은 학생이다. 무작위로 매번 뽑으면 같은 학생이 겹치므로 섞어 두고 한 명씩 꺼낸다.
  deck: string[];
};

export type QuizSource = { stories: StoriesByStudent; random: () => number };

// 한두 편뿐인 학생끼리는 거의 모두 비슷해 찍는 문제가 된다.
const minCount = 3;

function countOf({ stories }: QuizSource, studentId: string): number {
  return stories.get(studentId)?.length ?? 0;
}

function shuffle(ids: string[], random: () => number): string[] {
  const shuffled = [...ids];
  for (let last = shuffled.length - 1; last > 0; last -= 1) {
    const picked = Math.floor(random() * (last + 1));
    [shuffled[last], shuffled[picked]] = [shuffled[picked], shuffled[last]];
  }
  return shuffled;
}

type Difficulty = { minRatio: number; maxRatio: number };

// 차이가 늘 크면 학생을 몰라도 왼쪽 편수만 보고 맞힌다. 맞힐수록 비슷한 학생끼리 붙인다.
function difficultyFor(streak: number): Difficulty {
  if (streak < 3) return { minRatio: 2, maxRatio: Infinity };
  if (streak < 6) return { minRatio: 1.5, maxRatio: 3 };
  if (streak < 10) return { minRatio: 1.2, maxRatio: 2 };
  return { minRatio: 1, maxRatio: 1.5 };
}

// 난이도에 맞으면 1이고, 벗어날수록 크다.
function missOf(ratio: number, { minRatio, maxRatio }: Difficulty): number {
  if (ratio < minRatio) return minRatio / ratio;
  if (ratio > maxRatio) return ratio / maxRatio;
  return 1;
}

// 덱에 있는 학생은 그대로 앞에 두고 나머지를 섞어 뒤에 붙인다.
function refill(deck: string[], source: QuizSource): string[] {
  const eligible = [...source.stories.keys()].filter(
    (id) => !deck.includes(id) && countOf(source, id) >= minCount,
  );
  return [...deck, ...shuffle(eligible, source.random)];
}

function dealFrom(
  leftId: string,
  deck: string[],
  source: QuizSource,
  difficulty: Difficulty,
): HigherLowerRound | null {
  const left = countOf(source, leftId);
  let best: { rightId: string; miss: number } | null = null;
  for (const rightId of deck) {
    const right = countOf(source, rightId);
    // 편수가 같으면 정답이 없다. 건너뛴 학생은 덱에 남아 다음 문제에 나온다.
    if (left === right) continue;
    const miss = missOf(Math.max(left, right) / Math.min(left, right), difficulty);
    if (best === null || miss < best.miss) best = { rightId, miss };
    if (best.miss === 1) break;
  }
  if (best === null) return null;
  const { rightId } = best;
  return { leftId, rightId, deck: deck.filter((id) => id !== rightId) };
}

// 난이도가 조금 어긋나더라도 남은 학생을 먼저 쓴다. 덱을 일찍 섞으면 본 학생이 금방 또 나온다.
function deal(
  leftId: string,
  deck: string[],
  source: QuizSource,
  streak: number,
): HigherLowerRound | null {
  const difficulty = difficultyFor(streak);
  return (
    dealFrom(leftId, deck, source, difficulty) ??
    dealFrom(leftId, refill(deck, source), source, difficulty)
  );
}

// 다시 도전할 때도 남은 덱을 이어 써야 앞에서 본 학생이 바로 또 나오지 않는다.
export function startRound(source: QuizSource, deck: string[]): HigherLowerRound | null {
  const [leftId, ...rest] = deck.length > 0 ? deck : refill(deck, source);
  if (leftId === undefined) return null;
  return deal(leftId, rest, source, 0);
}

// 많은 쪽을 남기면 글이 많은 몇 명만 계속 보인다. 누가 많았든 오른쪽 학생이 왼쪽으로 간다.
export function nextRound(
  { rightId, deck }: HigherLowerRound,
  source: QuizSource,
  streak: number,
): HigherLowerRound | null {
  return deal(rightId, deck, source, streak);
}
