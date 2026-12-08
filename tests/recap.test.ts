import assert from "node:assert/strict";
import test from "node:test";
import { computePersonalRecap, percentagesSummingTo100 } from "../src/recap/personalRecap.ts";
import type { VisitIndex } from "../src/recap/types.ts";

const sampleIndex: VisitIndex = {
  characters: [
    { id: "kei", name: "케이", school: "millennium", globalRank: 1 },
    { id: "aris", name: "아리스", school: "millennium", globalRank: 6 },
    { id: "izuna", name: "이즈나", school: "hyakkiyako", globalRank: 28 },
  ],
  clubs: [{ id: "game-development", name: "게임개발부" }],
  artists: [
    { key: "x:kakapomilk", name: "@kakapomilk" },
    { key: "pixiv:12345", name: "작가B" },
  ],
  months: ["2026-10", "2026-11"],
  posts: {
    // 같은 묶음(t:g1)에 속한 아카·디시 글 2개
    "arca-1": [0, "t:g1", 0, [0, 1], [0], [0]],
    "dc-1": [0, "t:g1", 0, [0, 1], [0], [0]],
    // 번역 단건
    "arca-2": [0, "t:arca-2", 1, [0, 2], [], [0]],
    // 창작 단건
    "dc-3": [1, "c:dc-3", 1, [2], [], []],
  },
};

test("같은 묶음의 양쪽 글을 모두 열었어도 이야기 1편으로 중복 제거하고 취향 픽·단짝·월별 통계를 계산한다", () => {
  const result = computePersonalRecap(
    new Set(["arca-1", "dc-1", "arca-2", "dc-3", "arca-expired"]),
    2,
    sampleIndex,
  );

  assert.equal(result.matchedStories, 3);
  assert.equal(result.translationRead, 2);
  assert.equal(result.creativeRead, 1);
  assert.equal(result.totalLocalVisits, 5);
  assert.equal(result.uniqueCharactersMet, 3);
  assert.equal(result.followedArtistCount, 2);

  assert.deepEqual(
    result.topCharacters.map((c) => [c.id, c.count]),
    [
      ["kei", 2],
      ["izuna", 2],
      ["aris", 1],
    ],
  );
  // 전체 순위 10위 밖(28위)인데 2편 읽은 이즈나가 취향 픽으로 뽑힌다.
  assert.equal(result.hiddenGem?.id, "izuna");
  // millennium과 hyakkiyako가 모두 2편씩 집계된다.
  assert.equal(result.topSchool?.count, 2);
  assert.equal(result.schools.length, 2);
  assert.deepEqual(result.topClubs, [{ id: "game-development", name: "게임개발부", count: 1 }]);
  assert.equal(result.busiestMonth?.month, "2026-11");
  assert.equal(result.busiestMonth?.count, 2);
  assert.equal(result.topDuos.length, 2);
});

test("방문 기록이 비어 있으면 안전한 빈 요약을 돌려준다", () => {
  const result = computePersonalRecap(new Set(), 0, sampleIndex);
  assert.equal(result.matchedStories, 0);
  assert.equal(result.topSchool, null);
  assert.equal(result.hiddenGem, null);
  assert.equal(result.busiestMonth, null);
  assert.deepEqual(result.topCharacters, []);
  assert.deepEqual(result.topArtists, []);
});

test("학원 비율은 보이는 상위 학원끼리 합이 정확히 100이 되게 나눈다", () => {
  assert.deepEqual(percentagesSummingTo100([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(percentagesSummingTo100([80, 71, 41, 34, 15]), [33, 30, 17, 14, 6]);
  assert.deepEqual(percentagesSummingTo100([]), []);
  assert.deepEqual(percentagesSummingTo100([0, 0]), [0, 0]);
});
