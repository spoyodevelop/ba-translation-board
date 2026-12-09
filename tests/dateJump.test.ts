import assert from "node:assert/strict";
import { test } from "node:test";
import { dateRange, pageForDate } from "../src/web/dateJump.ts";

const at = (month: number, day: number, hour = 12) =>
  new Date(2026, month - 1, day, hour).getTime();

// 페이지당 2개: [10/20, 10/18] [10/18 새벽, 10/15] [10/10]
const times = [at(10, 20), at(10, 18), at(10, 18, 1), at(10, 15), at(10, 10)];

test("고른 날짜에 쓴 첫 글이 있는 페이지로 간다", () => {
  assert.equal(pageForDate(times, "2026-10-20", 2), 1);
  assert.equal(pageForDate(times, "2026-10-18", 2), 1);
  assert.equal(pageForDate(times, "2026-10-15", 2), 2);
  assert.equal(pageForDate(times, "2026-10-10", 2), 3);
});

test("그날 글이 없으면 더 오래된 가장 가까운 글로 간다", () => {
  assert.equal(pageForDate(times, "2026-10-17", 2), 2);
  assert.equal(pageForDate(times, "2026-10-12", 2), 3);
});

test("목록 기간 밖이나 입력 중인 날짜는 이동하지 않는다", () => {
  assert.equal(pageForDate(times, "2026-10-09", 2), null);
  assert.equal(pageForDate(times, "2026-10-21", 2), null);
  assert.equal(pageForDate(times, "0002-10-15", 2), null);
  assert.equal(pageForDate(times, "", 2), null);
  assert.equal(pageForDate([], "2026-10-15", 2), null);
});

test("고를 수 있는 기간은 목록 양 끝 글의 로컬 달력 날짜다", () => {
  assert.deepEqual(dateRange([at(12, 31, 23), at(1, 5, 0)]), {
    oldest: "2026-01-05",
    newest: "2026-12-31",
  });
  assert.equal(dateRange([]), null);
});
