import assert from "node:assert/strict";
import test from "node:test";
import { daysUntilEvent, findBoothInBody, findEvent, findEventMention } from "../src/promo/events.ts";

const december = "2026-12-14T00:00:00.000Z";

test("제목의 행사 이름과 부스 번호를 찾는다", () => {
  const cases: [string, string, string | null][] = [
    ["[12서코]AA01~02 통판 합니다", "comicworld-2026-12", "AA01~02"],
    ["[12서코/AB_03]예시 부스", "comicworld-2026-12", "AB03"],
    ["[12서코/양일/AC 04,05] 예시 굿즈", "comicworld-2026-12", "AC04~05"],
    ["AD06 07 겨울서코 참가합니다", "comicworld-2026-12", "AD06~07"],
    ["2월 일페 부스 AB12", "illustar-fes-15", "AB12"],
  ];
  for (const [title, eventId, booth] of cases) {
    const posted = title.includes("일페") ? "2027-01-20T00:00:00.000Z" : december;
    assert.deepEqual(findEventMention(title, posted), { eventId, booth }, title);
  }
});

test("12서코를 1월이나 2월 행사로 읽지 않는다", () => {
  assert.equal(findEventMention("12서코 통판", "2027-01-05T00:00:00.000Z")?.eventId, "comicworld-2026-12");
  assert.equal(findEventMention("1월 서코 부스", "2027-01-05T00:00:00.000Z")?.eventId, "comicworld-341");
});

test("어느 행사인지 모르거나 시기가 맞지 않으면 잇지 않는다", () => {
  assert.equal(findEventMention("서코 많이 보러오세요", december), null);
  assert.equal(findEventMention("12서코 통판", "2027-11-20T00:00:00.000Z"), null);
});

test("남은 날은 한국 날짜로 센다", () => {
  const event = findEvent("comicworld-341")!;
  assert.equal(daysUntilEvent(event, Date.parse("2026-12-16T12:00:00+09:00")), 24);
  assert.equal(daysUntilEvent(event, Date.parse("2027-01-10T23:59:00+09:00")), 0);
  assert.equal(daysUntilEvent(event, Date.parse("2027-01-11T00:00:00+09:00")), null);
});

test("본문에서는 부스 번호가 붙은 행사만 참가로 본다", () => {
  const posted = "2026-12-28T00:00:00.000Z";
  assert.equal(findBoothInBody("남은 책은 2월 일페에 가져갑니다.", posted), null);
  assert.deepEqual(findBoothInBody("1월 서코 AE 08 09 에서 만나요", posted), {
    eventId: "comicworld-341",
    booth: "AE08~09",
  });
});
