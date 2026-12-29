import assert from "node:assert/strict";
import { test } from "node:test";
import { createPersonalStateStore, personalKeys } from "../src/web/personalState.ts";
import { findReadMark, isUnread } from "../src/web/readMark.ts";

const group = (publishedAt: number, ...ids: string[]) => ({
  publishedAt,
  posts: ids.map((id) => ({ id })),
});
const groups = [group(50, "arca-5"), group(40, "arca-4", "dc-4"), group(30, "arca-3"), group(20, "dc-2")];

test("연 글과 그 아래는 읽은 것으로 치고 위의 안 읽은 묶음만 센다", () => {
  const visited = new Set(["arca-3"]);
  assert.deepEqual(findReadMark(groups, visited, 30), { index: 2, unreadAbove: 2 });
  assert.deepEqual(groups.map((g) => isUnread(g, visited, 30)), [true, true, false, false]);
});

test("읽은 글이 다시 올라와 맨 위로 가도 선은 그대로다", () => {
  const bumped = [group(60, "arca-3", "dc-6"), ...groups.slice(0, 2), groups[3]];
  assert.deepEqual(findReadMark(bumped, new Set(["arca-3"]), 30), { index: 3, unreadAbove: 2 });
});

test("연 글이 없거나 위에 안 읽은 글이 없으면 선을 두지 않는다", () => {
  assert.equal(findReadMark(groups, new Set(), null), null);
  assert.equal(findReadMark(groups, new Set(["arca-5"]), 50), null);
  assert.equal(findReadMark(groups, new Set(), 10), null);
  assert.equal(isUnread(groups[1], new Set(["dc-4"]), null), false);
});

const minute = 60_000;

function personalStore() {
  const values = new Map<string, string>();
  const store = createPersonalStateStore({
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
  });
  return { values, store };
}

test("보는 동안 글을 열어도 선은 그대로고, 한 시간 넘게 비웠다 오면 연 데까지 올라간다", () => {
  const { store } = personalStore();
  assert.equal(store.visitBoard("translation", 0).translation?.readUntil, null);
  store.openUntil("translation", 30, 5 * minute);
  // 나중에 더 옛 글을 열어도 가장 최신 글이 기준이다.
  assert.equal(store.openUntil("translation", 20, 10 * minute).translation?.readUntil, null);
  // 원문을 읽고 돌아오거나 새로고침한 것은 같은 방문이다. 마지막으로 본 때부터 잰다.
  assert.equal(store.visitBoard("translation", 60 * minute).translation?.readUntil, null);
  assert.equal(store.visitBoard("translation", 110 * minute).translation?.readUntil, null);
  assert.equal(store.visitBoard("translation", 170 * minute).translation?.readUntil, 30);
  // 아무 글도 열지 않고 간 방문은 선을 옮기지 않는다.
  assert.equal(store.visitBoard("translation", 400 * minute).translation?.readUntil, 30);
});

test("돌아와서 목록이 갱신되기 전에 글부터 열어도 선은 지난 방문에 연 데까지만 올라간다", () => {
  const { store } = personalStore();
  store.openUntil("translation", 30, 0);
  assert.equal(store.openUntil("translation", 40, 180 * minute).translation?.readUntil, 30);
  assert.equal(store.visitBoard("translation", 181 * minute).translation?.readUntil, 30);
  assert.equal(store.visitBoard("translation", 300 * minute).translation?.readUntil, 40);
});

test("읽은 위치는 탭마다 따로 두고 모양이 다른 값은 버린다", () => {
  const { store, values } = personalStore();
  store.openUntil("translation", 30, 0);
  const creative = store.openUntil("creative", 10, 0).creative;
  assert.equal(store.readReadPlaces().translation?.openedUntil, 30);
  values.set(
    personalKeys.readPlaces,
    JSON.stringify({ translation: { readUntil: "30" }, creative, other: creative }),
  );
  assert.deepEqual(store.readReadPlaces(), { creative });
});
