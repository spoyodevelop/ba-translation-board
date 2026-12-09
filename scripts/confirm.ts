import { createInterface } from "node:readline/promises";

// 숨김은 방문자 화면에서 글을 바로 빼므로, 사람이 범위를 보고 y를 입력해야만 진행한다.
export async function confirm(question: string): Promise<boolean> {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await prompt.question(`${question} (y/N) `);
    return answer.trim().toLowerCase() === "y";
  } finally {
    prompt.close();
  }
}
