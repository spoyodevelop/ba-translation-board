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

// 1월과 3월은 코믹월드가 하나뿐이라 "1코", "3코"만 적어도 어느 행사인지 정해진다. 2월은 수원과 부산이 있어 "2코"로는 모른다.
// "1코스트"나 "냥1코대전쟁"을 행사로 읽지 않게 앞뒤 글자를 본다. 구형 Safari가 읽지 못하는 뒤돌아보기(?<!)는 쓰지 않는다.
// 2026-12-16에 comicw.net, illustar.net에서 확인했다. 코미케는 언론 보도, 12월 서코 날짜는 참가자 글 기준이다.
export const doujinEvents: DoujinEvent[] = [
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
    id: "comicworld-341",
    name: "1월 일산 코믹월드",
    shortName: "1코 일산",
    startDate: "2027-01-09",
    endDate: "2027-01-10",
    place: "일산 킨텍스",
    url: "https://comicw.net/",
    titlePattern: /(?:^|\D)1\s*월?\s*(?:서코|일코|코일산|코믹|일산)|(?:^|[^\d가-힣])1\s*월?\s*코(?=$|[^가-힣]|에|때|용)|코믹월드\s*341/,
    boothPattern: ilsanComicworldBooth,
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
  {
    id: "comicworld-342",
    name: "2월 수원 코믹월드",
    shortName: "2코 수원",
    startDate: "2027-02-13",
    endDate: "2027-02-14",
    place: "수원메쎄",
    url: "https://comicw.net/",
    titlePattern: /(?:^|\D)2\s*월?\s*(?:수코|코수원|수원)|수원\s*코믹월드|코믹월드\s*342/,
    boothPattern: null,
  },
  {
    id: "comicworld-343",
    name: "2월 부산 코믹월드",
    shortName: "2코 부산",
    startDate: "2027-02-27",
    endDate: "2027-02-28",
    place: "부산 벡스코",
    url: "https://comicw.net/",
    titlePattern: /(?:^|\D)2\s*월?\s*(?:부코|코부산|부산)|부산\s*코믹월드|코믹월드\s*343/,
    boothPattern: null,
  },
  {
    id: "comicworld-344",
    name: "3월 일산 코믹월드",
    shortName: "3코 일산",
    startDate: "2027-03-20",
    endDate: "2027-03-21",
    place: "일산 킨텍스",
    url: "https://comicw.net/",
    titlePattern: /(?:^|\D)3\s*월?\s*(?:서코|일코|코일산|코믹|일산)|(?:^|[^\d가-힣])3\s*월?\s*코(?=$|[^가-힣]|에|때|용)|코믹월드\s*344/,
    boothPattern: ilsanComicworldBooth,
  },
];

const dayMs = 24 * 60 * 60_000;
const noticePeriodDays = 60;
const aftermathDays = 45;

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / dayMs;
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
    doujinEvents.find(
      (event) =>
        posted >= dayNumber(event.startDate) - noticePeriodDays &&
        posted <= dayNumber(event.endDate) + aftermathDays &&
        event.titlePattern.test(text),
    ) ?? null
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
