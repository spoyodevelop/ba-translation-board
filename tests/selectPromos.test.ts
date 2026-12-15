import assert from "node:assert/strict";
import test from "node:test";
import { selectPromos } from "../src/promo/selectPromos.ts";
import type { ListedPost, Source } from "../src/shared/post.ts";

function post(source: Source, no: number, author: string, title: string, minute: number): ListedPost {
  return {
    id: `${source}-${no}`,
    source,
    sourceId: String(no),
    title,
    url: `https://example.com/${source}/${no}`,
    author,
    authorId: null,
    publishedAt: new Date(Date.UTC(2026, 11, 15, 0, minute)).toISOString(),
    duplicateGroupId: null,
  };
}
const now = Date.UTC(2026, 11, 16);
const ids = (groups: ListedPost[][]) => groups.map((group) => group.map((item) => item.id));

test("양쪽에 올린 같은 홍보는 닉네임이 달라도 하나로 묶는다", () => {
  const groups = selectPromos(
    [
      post("arca", 1, "작가A", "[12서코/통판] 예시 굿즈 통판 홍보", 0),
      post("dc", 2, "작가B", "[12서코/통판] 예시 굿즈 통판 홍보", 3),
    ],
    { limit: 10, now },
  );
  assert.deepEqual(ids(groups), [["dc-2", "arca-1"]]);
});

test("작가마다 최근 홍보만 남기고 여러 사람이 쓰는 기본 닉네임은 뺀다", () => {
  const groups = selectPromos(
    [
      post("dc", 1, "작가A", "부스 준비 끝났어요", 0),
      post("dc", 2, "작가A", "남은 회지 통판합니다", 600),
      post("dc", 4, "ㅇㅇ", "굿즈 통판", 800),
    ],
    { limit: 10, now },
  );
  assert.deepEqual(ids(groups), [["dc-2"]]);
});

test("사이트가 다르면 닉네임이 같아도 제목이 다른 홍보를 합치지 않는다", () => {
  const groups = selectPromos(
    [
      post("arca", 1, "작가A", "예시 회지 통판", 0),
      post("dc", 2, "작가A", "새 굿즈 나왔어요", 5),
    ],
    { limit: 10, now },
  );
  assert.deepEqual(ids(groups), [["dc-2"], ["arca-1"]]);
});

test("30일이 지난 홍보는 내린다", () => {
  const fresh = post("dc", 1, "작가A", "굿즈 통판", 0);
  const posted = Date.parse(fresh.publishedAt);
  const lifetime = 30 * 24 * 60 * 60_000;
  assert.deepEqual(ids(selectPromos([fresh], { limit: 10, now: posted + lifetime })), [["dc-1"]]);
  assert.deepEqual(ids(selectPromos([fresh], { limit: 10, now: posted + lifetime + 1 })), []);
});
