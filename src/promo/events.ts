// 동인 행사 일정이다. 한 달에 몇 개뿐이고 틀리면 헛걸음하게 되므로, 공식 사이트를 보고 사람이 적는다.
// 날짜는 한국·일본 현지 날짜이고 마지막 날을 포함한다.
export type DoujinEvent = {
  id: string;
  name: string;
  // 카드 뱃지처럼 좁은 곳에 쓰는 이름이다. 코믹월드는 공식 태그(#1코일산)를 따른다.
  shortName: string;
  startDate: string;
  endDate: string;
  place: string;
  // 공식 안내 주소다. 확인하지 못한 행사는 null로 둔다.
  url: string | null;
  // 글 제목에서 이 행사를 부르는 말이다. 해마다 되풀이되는 말이라 글 작성일과 함께 본다.
  titlePattern: RegExp;
  // 줄 이름, 첫 번호, 이어지는 끝 번호를 찾는다. 행사마다 모양이 달라 실제 표기를 확인한 행사만 적고,
  // 확인하지 못했으면 null로 둬서 틀린 번호로 헛걸음하지 않게 한다.
  boothPattern: RegExp | null;
};

// "AA01~02", "AB_03", "AC 04,05", "AD06-07", "AE_08 AE_09"처럼 적는다. 2026년 7월·11월·12월 일산 행사 글에서 확인했다.
// 번호 뒤의 "12서코", "12월", "12/13"은 끝 번호로 읽지 않는다.
const ilsanComicworldBooth =
  /(?:^|[^A-Za-z])([A-Z]{2})[\s_-]?(\d{2})(?!\d)(?:\s*[-~,.\s]\s*(?:\1[\s_-]?)?(\d{2})(?!\d|\s*(?:월|서코|일코|코|\/\s*\d)))?/;

const dayMs = 24 * 60 * 60_000;
const noticePeriodDays = 60;
const aftermathDays = 45;

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / dayMs;

// 행사 글이 올라오는 기간이다. 행사 전 홍보부터 끝난 뒤의 통판과 후기까지 본다.
function postingPeriod(event: { startDate: string; endDate: string }) {
  return {
    from: dayNumber(event.startDate) - noticePeriodDays,
    to: dayNumber(event.endDate) + aftermathDays,
  };
}

export type ComicworldRegion = {
  name: string;
  // "2월 수코"처럼 지역 이름 대신 쓰는 줄임말이다.
  nicknames: string[];
  place: string;
  boothPattern: RegExp | null;
};

const ilsan: ComicworldRegion = {
  name: "일산",
  nicknames: ["서코", "일코"],
  place: "일산 킨텍스",
  boothPattern: ilsanComicworldBooth,
};
const suwon: ComicworldRegion = {
  name: "수원",
  nicknames: ["수코"],
  place: "수원메쎄",
  boothPattern: null,
};
const busan: ComicworldRegion = {
  name: "부산",
  nicknames: ["부코"],
  place: "부산 벡스코",
  boothPattern: null,
};

export type Comicworld = { round: number; region: ComicworldRegion; startDate: string; endDate: string };

// 회차는 공식 번호이고 행사 ID가 되어 DB에 저장된다. 2026-12-16에 comicw.net에서 확인했다.
// 끝난 행사도 aftermathDays가 지나기 전에는 지우지 않는다. 먼저 지우면 수원 통판 글의 "2코"가 같은 달 부산으로 이어진다.
const comicworlds: Comicworld[] = [
  { round: 341, region: ilsan, startDate: "2027-01-09", endDate: "2027-01-10" },
  { round: 342, region: suwon, startDate: "2027-02-13", endDate: "2027-02-14" },
  { round: 343, region: busan, startDate: "2027-02-27", endDate: "2027-02-28" },
  { round: 344, region: ilsan, startDate: "2027-03-20", endDate: "2027-03-21" },
];

const yearMonth = (date: string) => date.slice(0, 7);
const monthOf = (date: string) => Number(date.slice(5, 7));

function postsOverlap(a: Comicworld, b: Comicworld): boolean {
  const first = postingPeriod(a);
  const second = postingPeriod(b);
  return first.from <= second.to && second.from <= first.to;
}

// "1코"는 그달 코믹월드가 하나일 때만, "수원 코믹월드"는 글이 올라오는 기간에 그 지역 행사가 하나일 때만 어느 행사인지 정해진다.
// 행사마다 표시해 두면 일정을 더할 때 다른 행사의 표시를 고치는 것을 잊기 쉬워, 일정에서 센다.
function comicworldTitle(comicworld: Comicworld, schedule: Comicworld[]): RegExp {
  const { round, region, startDate } = comicworld;
  const others = schedule.filter((other) => other !== comicworld);
  const isOnlyOneInMonth = !others.some(
    (other) => yearMonth(other.startDate) === yearMonth(startDate),
  );
  const isOnlyOneInRegion = !others.some(
    (other) => other.region === region && postsOverlap(other, comicworld),
  );
  const month = String.raw`${monthOf(startDate)}\s*월?\s*`;
  const names = [...region.nicknames, String.raw`(?:코\s*)?${region.name}`];
  if (isOnlyOneInMonth) names.push("코믹");
  const patterns = [
    String.raw`(?:^|\D)${month}(?:${names.join("|")})`,
    String.raw`코믹월드\s*${round}`,
  ];
  // "1코스트"나 "냥1코대전쟁"을 행사로 읽지 않게 앞뒤 글자를 본다. 구형 Safari가 읽지 못하는 뒤돌아보기(?<!)는 쓰지 않는다.
  if (isOnlyOneInMonth) patterns.push(String.raw`(?:^|[^\d가-힣])${month}코(?=$|[^가-힣]|에|때|용)`);
  if (isOnlyOneInRegion) patterns.push(String.raw`${region.name}\s*코믹월드`);
  return new RegExp(patterns.join("|"));
}

function comicworldEvent(comicworld: Comicworld, schedule: Comicworld[]): DoujinEvent {
  const { round, region, startDate, endDate } = comicworld;
  const month = monthOf(startDate);
  return {
    id: `comicworld-${round}`,
    name: `${month}월 ${region.name} 코믹월드`,
    shortName: `${month}코 ${region.name}`,
    startDate,
    endDate,
    place: region.place,
    url: "https://comicw.net/",
    titlePattern: comicworldTitle(comicworld, schedule),
    boothPattern: region.boothPattern,
  };
}

export function comicworldEvents(schedule: Comicworld[]): DoujinEvent[] {
  return schedule.map((comicworld) => comicworldEvent(comicworld, schedule));
}

// 2026-12-16에 illustar.net에서 확인했다. 코미케는 언론 보도, 12월 서코 날짜는 참가자 글 기준이다.
// 12월 서코는 "겨울 서코"처럼 따로 부르는 말이 있어 다른 코믹월드와 묶지 않는다.
const otherEvents: DoujinEvent[] = [
  {
    id: "comicworld-2026-12",
    name: "12월 서코",
    shortName: "12월 서코",
    startDate: "2026-12-12",
    endDate: "2026-12-13",
    place: "",
    url: null,
    titlePattern: /12\s*월?\s*(?:서코|서울\s*코믹월드)|서코\s*12|12코(?!스)|겨울\s*서코/,
    boothPattern: ilsanComicworldBooth,
  },
  {
    id: "comiket-109",
    name: "코미케 C109",
    shortName: "코미케 C109",
    startDate: "2026-12-29",
    endDate: "2026-12-31",
    place: "도쿄 빅사이트",
    url: null,
    titlePattern: /코미케|코믹\s*마켓|C109/i,
    boothPattern: null,
  },
  {
    id: "illustar-fes-15",
    name: "일러스타 페스 15",
    shortName: "일러스타 페스 15",
    startDate: "2027-02-13",
    endDate: "2027-02-14",
    place: "일산",
    url: "https://illustar.net/",
    titlePattern: /일페|일러스타/,
    boothPattern: null,
  },
];

export const doujinEvents: DoujinEvent[] = [
  ...otherEvents,
  ...comicworldEvents(comicworlds),
].sort((a, b) => a.startDate.localeCompare(b.startDate));

const koreanDayNumber = (time: number) => Math.floor((time + 9 * 60 * 60_000) / dayMs);

export type EventMention = { eventId: string; booth: string | null };

// 한 부스가 나란히 쓰는 자리는 몇 칸뿐이다. 더 벌어진 숫자는 날짜나 수량으로 본다.
const maxBoothSpan = 3;

function boothName([, row, first, last]: RegExpMatchArray): string {
  const span = Number(last) - Number(first);
  const isRange = span > 0 && span <= maxBoothSpan;
  return isRange ? `${row}${first}~${last}` : `${row}${first}`;
}

function findBooth(event: DoujinEvent, title: string): string | null {
  const match = event.boothPattern?.exec(title);
  return match ? boothName(match) : null;
}

// 그냥 "서코"처럼 어느 행사인지 모르는 글은 짐작하지 않는다.
function findNamedEvent(text: string, publishedAt: string): DoujinEvent | null {
  const posted = koreanDayNumber(Date.parse(publishedAt));
  return (
    doujinEvents.find((event) => {
      const { from, to } = postingPeriod(event);
      return posted >= from && posted <= to && event.titlePattern.test(text);
    }) ?? null
  );
}

const boothContextLength = 40;

// 본문에는 다음 행사 예고나 지난 행사 이야기도 섞인다. 행사 이름 바로 근처에 부스 번호가 있을 때만 참가로 본다.
function findBoothMentions(text: string, publishedAt: string): EventMention[] {
  const found = doujinEvents.flatMap((event) => {
    if (!event.boothPattern) return [];
    return [...text.matchAll(new RegExp(event.boothPattern, "g"))].flatMap((match) => {
      const nearby = text.slice(
        Math.max(0, match.index - boothContextLength),
        match.index + boothContextLength,
      );
      if (findNamedEvent(nearby, publishedAt) !== event) return [];
      return [{ index: match.index, mention: { eventId: event.id, booth: boothName(match) } }];
    });
  });
  // 여러 행사가 나오면 글에서 먼저 말한 쪽을 앞에 둔다.
  return found.sort((a, b) => a.index - b.index).map(({ mention }) => mention);
}

// 어느 행사인지는 제목을 먼저 믿고, 제목에 없는 부스 번호만 본문에서 채운다.
export function findEventMention(post: {
  title: string;
  text: string;
  publishedAt: string;
}): EventMention | null {
  const inBody = findBoothMentions(post.text, post.publishedAt);
  const event = findNamedEvent(post.title, post.publishedAt);
  if (!event) return inBody[0] ?? null;
  const sameEvent = inBody.find((mention) => mention.eventId === event.id);
  return { eventId: event.id, booth: findBooth(event, post.title) ?? sameEvent?.booth ?? null };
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
