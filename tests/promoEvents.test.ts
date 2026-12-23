import assert from "node:assert/strict";
import test from "node:test";
import { comicworldEvents, daysUntilEvent, findEvent, findEventMention } from "../src/promo/events.ts";
import type { ComicworldRegion } from "../src/promo/events.ts";

const december = "2026-12-14T00:00:00.000Z";

const inTitle = (title: string, publishedAt: string) =>
  findEventMention({ title, text: "", publishedAt });
const inBody = (text: string, publishedAt: string, title = "예시 굿즈") =>
  findEventMention({ title, text, publishedAt });

test("제목의 행사 이름과 부스 번호를 찾는다", () => {
  const cases: [string, string, string | null][] = [
    ["[12서코]AA01~02 통판 합니다", "comicworld-2026-12", "AA01~02"],
    ["[12서코/AB_03]예시 부스", "comicworld-2026-12", "AB03"],
    ["[12서코/양일/AC 04,05] 예시 굿즈", "comicworld-2026-12", "AC04~05"],
    ["AD06 07 겨울서코 참가합니다", "comicworld-2026-12", "AD06~07"],
    ["[12서코/AE08-09] 예시 부스", "comicworld-2026-12", "AE08~09"],
    ["[12서코/AF_10 AF_11/양일] 예시 부스", "comicworld-2026-12", "AF10~11"],
  ];
  for (const [title, eventId, booth] of cases)
    assert.deepEqual(inTitle(title, december), { eventId, booth }, title);
});

test("12서코를 1월이나 2월 행사로 읽지 않는다", () => {
  assert.equal(inTitle("12서코 통판", "2027-01-05T00:00:00.000Z")?.eventId, "comicworld-2026-12");
  assert.equal(inTitle("1월 서코 부스", "2027-01-05T00:00:00.000Z")?.eventId, "comicworld-341");
});

test("1월과 3월 행사는 줄여 쓴 이름으로도 찾는다", () => {
  const january = "2026-12-22T00:00:00.000Z";
  assert.deepEqual(inTitle("[1코] AB_09 예시 부스 선입금", january), {
    eventId: "comicworld-341",
    booth: "AB09",
  });
  for (const title of ["1코 AB_09 예시 굿즈", "[1월코믹/선입금] 예시 달력", "1월 코믹 예시", "1코에 낼 굿즈", "#1코일산 예시"])
    assert.equal(inTitle(title, january)?.eventId, "comicworld-341", title);
  assert.equal(inTitle("[3코] 예시 부스", "2027-03-01T00:00:00.000Z")?.eventId, "comicworld-344");
});

test("같은 달에 코믹월드가 둘이면 지역이나 회차가 있을 때만 잇는다", () => {
  const february = "2027-02-01T00:00:00.000Z";
  for (const title of ["2코 예시 굿즈", "[2월코믹] 예시 굿즈"]) assert.equal(inTitle(title, february), null, title);
  for (const title of ["2코 수원 예시", "2코수원 예시", "2월 수코 예시", "수원 코믹월드 예시", "코믹월드 342 예시"])
    assert.equal(inTitle(title, february)?.eventId, "comicworld-342", title);
  for (const title of ["2코 부산 예시", "2부코 예시"])
    assert.equal(inTitle(title, february)?.eventId, "comicworld-343", title);
});

test("월 없이 지역만 적은 이름은 글이 올라오는 기간이 겹치는 같은 지역 행사가 없을 때만 잇는다", () => {
  const region: ComicworldRegion = { name: "예시", nicknames: [], place: "", boothPattern: null };
  const on = (round: number, date: string) => ({ round, region, startDate: date, endDate: date });
  const matched = (...dates: string[]) =>
    comicworldEvents(dates.map((date, index) => on(index + 1, date)))
      .filter((event) => event.titlePattern.test("예시 코믹월드 부스"))
      .map((event) => event.startDate);
  assert.deepEqual(matched("2027-02-13", "2027-08-14"), ["2027-02-13", "2027-08-14"]);
  assert.deepEqual(matched("2027-02-13", "2027-04-10"), []);
  // 하루라도 겹치면 어느 행사 글인지 모르는 날이 생긴다. 60일 전과 45일 뒤를 더한 105일이 경계다.
  assert.deepEqual(matched("2027-02-13", "2027-05-29"), []);
  assert.deepEqual(matched("2027-02-13", "2027-05-30"), ["2027-02-13", "2027-05-30"]);
});

test("줄여 쓴 이름과 비슷한 말은 잇지 않는다", () => {
  for (const title of ["1코스트 스킬", "냥1코대전쟁", "3성 1111 코토네", "11코 예시", "21코믹 예시"])
    assert.equal(inTitle(title, "2026-12-22T00:00:00.000Z"), null, title);
});

test("어느 행사인지 모르거나 시기가 맞지 않으면 잇지 않는다", () => {
  assert.equal(inTitle("서코 많이 보러오세요", december), null);
  assert.equal(inTitle("12서코 통판", "2027-11-20T00:00:00.000Z"), null);
});

test("남은 날은 한국 날짜로 센다", () => {
  const event = findEvent("comicworld-341")!;
  assert.equal(daysUntilEvent(event, Date.parse("2026-12-16T12:00:00+09:00")), 24);
  assert.equal(daysUntilEvent(event, Date.parse("2027-01-10T23:59:00+09:00")), 0);
  assert.equal(daysUntilEvent(event, Date.parse("2027-01-11T00:00:00+09:00")), null);
});

test("본문에서는 부스 번호가 붙은 행사만 참가로 본다", () => {
  const posted = "2026-12-28T00:00:00.000Z";
  assert.equal(inBody("남은 책은 2월 일페에 가져갑니다.", posted), null);
  assert.deepEqual(inBody("1월 서코 AE 08 09 에서 만나요", posted), {
    eventId: "comicworld-341",
    booth: "AE08~09",
  });
});

test("부스 번호 뒤의 날짜나 수량을 끝 번호로 읽지 않는다", () => {
  for (const title of ["AA11 12서코 통판", "[12서코] AA11 12월 13일", "[12서코] AA11 12/13", "[12서코] AA11 30개 남았어요"])
    assert.equal(inTitle(title, december)?.booth, "AA11", title);
});

test("부스 모양을 확인하지 못한 행사는 번호 없이 행사만 잇는다", () => {
  assert.deepEqual(inTitle("2월 일페 부스 AB12", "2027-01-20T00:00:00.000Z"), {
    eventId: "illustar-fes-15",
    booth: null,
  });
});

test("제목에 없는 부스 번호는 같은 행사를 말하는 본문에서 채운다", () => {
  const posted = "2026-12-28T00:00:00.000Z";
  const title = "1월 서코 예시 굿즈";
  assert.equal(inBody("1월 서코 AA01 부스입니다", posted, title)?.booth, "AA01");
  assert.equal(inBody("12월 서코 때는 AB02 부스였어요", posted, title)?.booth, null);
});
