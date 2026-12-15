// 동인 행사 일정이다. 한 달에 몇 개뿐이고 틀리면 헛걸음하게 되므로, 공식 사이트를 보고 사람이 적는다.
// 날짜는 한국·일본 현지 날짜이고 마지막 날을 포함한다.
export type DoujinEvent = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  place: string;
  // 공식 안내 주소다. 확인하지 못한 행사는 null로 둔다.
  url: string | null;
  // 글 제목에서 이 행사를 부르는 말이다. 해마다 되풀이되는 말이라 글 작성일과 함께 본다.
  titlePattern: RegExp;
};

// 2026-12-16에 comicw.net, illustar.net에서 확인했다. 코미케는 언론 보도, 12월 서코 날짜는 참가자 글 기준이다.
export const doujinEvents: DoujinEvent[] = [
  {
    id: "comicworld-2026-12",
    name: "12월 서코",
    startDate: "2026-12-12",
    endDate: "2026-12-13",
    place: "",
    url: null,
    titlePattern: /12\s*월?\s*(?:서코|서울\s*코믹월드)|서코\s*12|12코(?!스)|겨울\s*서코/,
  },
  {
    id: "comiket-109",
    name: "코미케 C109",
    startDate: "2026-12-29",
    endDate: "2026-12-31",
    place: "도쿄 빅사이트",
    url: null,
    titlePattern: /코미케|코믹\s*마켓|C109/i,
  },
  {
    id: "comicworld-341",
    name: "1월 일산 코믹월드",
    startDate: "2027-01-09",
    endDate: "2027-01-10",
    place: "일산 킨텍스",
    url: "https://comicw.net/",
    titlePattern: /(?:^|\D)1\s*월?\s*(?:서코|일코|코일산|코믹월드|일산)|코믹월드\s*341/,
  },
  {
    id: "illustar-fes-15",
    name: "일러스타 페스 15",
    startDate: "2027-02-13",
    endDate: "2027-02-14",
    place: "일산",
    url: "https://illustar.net/",
    titlePattern: /일페|일러스타/,
  },
  {
    id: "comicworld-342",
    name: "2월 수원 코믹월드",
    startDate: "2027-02-13",
    endDate: "2027-02-14",
    place: "수원메쎄",
    url: "https://comicw.net/",
    titlePattern: /(?:^|\D)2\s*월?\s*(?:수코|코수원|수원)|수원\s*코믹월드|코믹월드\s*342/,
  },
  {
    id: "comicworld-343",
    name: "2월 부산 코믹월드",
    startDate: "2027-02-27",
    endDate: "2027-02-28",
    place: "부산 벡스코",
    url: "https://comicw.net/",
    titlePattern: /(?:^|\D)2\s*월?\s*(?:부코|코부산|부산)|부산\s*코믹월드|코믹월드\s*343/,
  },
  {
    id: "comicworld-344",
    name: "3월 일산 코믹월드",
    startDate: "2027-03-20",
    endDate: "2027-03-21",
    place: "일산 킨텍스",
    url: "https://comicw.net/",
    titlePattern: /(?:^|\D)3\s*월?\s*(?:서코|일코|코일산|코믹월드|일산)|코믹월드\s*344/,
  },
];

const dayMs = 24 * 60 * 60_000;
const noticePeriodDays = 60;
const aftermathDays = 45;

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / dayMs;
const koreanDayNumber = (time: number) => Math.floor((time + 9 * 60 * 60_000) / dayMs);

export type EventMention = { eventId: string; booth: string | null };

// "AA01~02", "AB_03", "AC 04,05", "AD06 07"처럼 적은 부스 번호를 한 모양으로 맞춘다.
function boothFromTitle(title: string): string | null {
  const match = /(?:^|[^A-Za-z])([A-Z]{2})[\s_-]?(\d{2})(?:\s*[~,.\s]\s*(\d{2})(?!\d))?/.exec(title);
  if (!match) return null;
  const [, row, first, last] = match;
  return last ? `${row}${first}~${last}` : `${row}${first}`;
}

// 행사 이름이 제목에 있을 때만 잇는다. 그냥 "서코"처럼 어느 행사인지 모르는 글은 짐작하지 않는다.
export function findEventMention(title: string, publishedAt: string): EventMention | null {
  const posted = koreanDayNumber(Date.parse(publishedAt));
  const event = doujinEvents.find(
    (candidate) =>
      posted >= dayNumber(candidate.startDate) - noticePeriodDays &&
      posted <= dayNumber(candidate.endDate) + aftermathDays &&
      candidate.titlePattern.test(title),
  );
  return event ? { eventId: event.id, booth: boothFromTitle(title) } : null;
}

const boothContextLength = 40;

// 본문에는 다음 행사 예고나 지난 행사 이야기도 섞인다. 행사 이름 바로 근처에 부스 번호가 있을 때만 참가로 본다.
export function findBoothInBody(text: string, publishedAt: string): EventMention | null {
  for (const { index } of text.matchAll(/[A-Z]{2}[\s_-]?\d{2}/g)) {
    const nearby = text.slice(Math.max(0, index - boothContextLength), index + boothContextLength);
    const mention = findEventMention(nearby, publishedAt);
    if (mention?.booth) return mention;
  }
  return null;
}

export function findEvent(eventId: string): DoujinEvent | null {
  return doujinEvents.find((event) => event.id === eventId) ?? null;
}

// 시작까지 남은 날이다. 행사 중이면 0, 끝났으면 null이다.
export function daysUntilEvent(event: DoujinEvent, now: number): number | null {
  const today = koreanDayNumber(now);
  if (today > dayNumber(event.endDate)) return null;
  return Math.max(0, dayNumber(event.startDate) - today);
}

export function upcomingEvents(now: number): DoujinEvent[] {
  return doujinEvents.filter((event) => daysUntilEvent(event, now) !== null);
}
