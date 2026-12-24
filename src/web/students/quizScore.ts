const bestKey = "translation-board-quiz-best";

export type QuizScore = { streak: number; best: number; isNewBest: boolean };

export function startScore(best: number): QuizScore {
  return { streak: 0, best, isNewBest: false };
}

export function addCorrect({ streak, best, isNewBest }: QuizScore): QuizScore {
  const next = streak + 1;
  if (next <= best) return { streak: next, best, isNewBest };
  return { streak: next, best: next, isNewBest: true };
}

// 최고 기록은 이 브라우저에만 둔다. 서버나 GA로 보내지 않는다.
export function readBest(storage: Pick<Storage, "getItem">): number {
  const best = Number(storage.getItem(bestKey));
  if (!Number.isSafeInteger(best) || best < 0) return 0;
  return best;
}

// 다른 창에서 세운 더 높은 기록을 덮지 않는다.
export function saveBest(storage: Pick<Storage, "getItem" | "setItem">, best: number) {
  if (best > readBest(storage)) storage.setItem(bestKey, String(best));
}
