// 날짜 입력값(YYYY-MM-DD)은 보는 사람의 달력 기준이라 로컬 시간대로 날짜를 나눈다.
function toDateInputValue(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export type DateRange = { oldest: string; newest: string };

// 날짜 칸에서 고를 수 있는 기간이자, pageForDate가 이동을 받아들이는 기간이다.
export function dateRange(newestFirstTimes: number[]): DateRange | null {
  if (newestFirstTimes.length === 0) return null;
  return {
    oldest: toDateInputValue(newestFirstTimes[newestFirstTimes.length - 1]),
    newest: toDateInputValue(newestFirstTimes[0]),
  };
}

// 목록은 최신순이므로, 고른 날짜가 끝나기 전에 쓴 첫 묶음이 있는 페이지로 간다.
// 그날 글이 없으면 그보다 오래된 가장 가까운 글이 있는 페이지가 된다.
// 목록 기간 밖의 날짜는 null이다. 연도를 한 자리씩 입력하는 중간값(0002-…)에 끝 페이지로 튀지 않게 한다.
export function pageForDate(
  newestFirstTimes: number[],
  date: string,
  pageSize: number,
): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const range = dateRange(newestFirstTimes);
  if (!match || range === null) return null;
  if (date < range.oldest || date > range.newest) return null;
  const [, year, month, day] = match;
  const dayEnd = new Date(Number(year), Number(month) - 1, Number(day) + 1).getTime();
  const index = newestFirstTimes.findIndex((time) => time < dayEnd);
  return Math.floor(index / pageSize) + 1;
}
