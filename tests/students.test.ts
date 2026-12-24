import assert from "node:assert/strict";
import { test } from "node:test";
import type { Character } from "../src/characters/characterList.ts";
import {
  boardFromSearch,
  isAllStudentsFromSearch,
  isQuizFromSearch,
  isStudentQuizFromSearch,
  isStudentsTabFromSearch,
  searchForAllStudents,
  searchForQuiz,
  searchForStudentQuiz,
  searchForStudents,
  searchForTab,
  studentFromSearch,
} from "../src/web/boardAddress.ts";
import type { PostGroup } from "../src/web/groupPosts.ts";
import { nextRound, startRound } from "../src/web/students/higherLowerRound.ts";
import { quizVerdict } from "../src/web/students/quizRound.ts";
import { addCorrect, readBest, saveBest, startScore } from "../src/web/students/quizScore.ts";
import {
  certainMatch,
  findStudents,
  groupBySchool,
  pickRival,
  storiesByStudent,
  storyRank,
  studentProfile,
  weeklyCounts,
} from "../src/web/students/studentStories.ts";

function group(
  key: string,
  publishedAt: string,
  studentIds: string[],
  recommendCounts: (number | null)[] = [null],
  artists: PostGroup["artists"] = [],
): PostGroup {
  return {
    key,
    publishedAt: Date.parse(publishedAt),
    artists,
    badges: studentIds.map((id) => ({ kind: "character", id, name: id })),
    posts: recommendCounts.map((recommendCount, index) => ({
      id: `dc-${key}${index}`,
      source: "dc",
      sourceId: `${key}${index}`,
      title: key,
      url: "https://example.test",
      author: null,
      publishedAt,
      recommendCount,
      duplicateGroupId: null,
    })),
  };
}

const student = (id: string, name: string, school: string | null): Character => ({
  id,
  name,
  familyName: null,
  school,
});

test("두 탭의 글을 학생별로 최신순으로 모으고 동아리 뱃지는 세지 않는다", () => {
  const withClub = group("a", "2026-12-01T00:00:00Z", ["mika"]);
  withClub.badges.push({ kind: "club", id: "tea-party", name: "티파티" });
  const stories = storiesByStudent({
    translation: [withClub],
    creative: [group("b", "2026-12-02T00:00:00Z", ["mika", "hina"])],
  });
  assert.deepEqual([...stories.keys()].sort(), ["hina", "mika"]);
  assert.deepEqual(stories.get("mika")!.map((story) => story.key), ["b", "a"]);
});

test("묶음은 한 편으로 세고 추천은 묶음에서 가장 큰 값으로 본다", () => {
  const artist = { key: "x:artist", name: "작가" };
  const stories = storiesByStudent({
    translation: [
      group("low", "2026-12-03T00:00:00Z", ["mika", "hina"], [10], [artist]),
      group("high", "2026-12-01T00:00:00Z", ["mika", "hina"], [3, 40], [artist]),
    ],
    creative: [group("none", "2026-12-02T00:00:00Z", ["mika", "aru"])],
  });
  const profile = studentProfile("mika", stories.get("mika")!);
  assert.deepEqual(profile.counts, { translation: 2, creative: 1 });
  assert.deepEqual(profile.popular.map((story) => story.key), ["high", "low"]);
  assert.deepEqual(profile.recent.map((story) => story.key), ["low", "none", "high"]);
  assert.deepEqual(profile.friends.map(({ id, count }) => [id, count]), [["hina", 2], ["aru", 1]]);
  assert.deepEqual(profile.artists, [{ id: "x:artist", name: "작가", count: 2 }]);
});

test("한국 시각 월요일로 주를 나누고 글이 없는 주도 남긴다", () => {
  const stories = storiesByStudent({
    // 한국 시각으로 12월 6일 일요일 23:59과 12월 7일 월요일 0:00이다.
    translation: [group("sun", "2026-12-06T14:59:00Z", ["mika"])],
    creative: [group("mon", "2026-12-06T15:00:00Z", ["mika"])],
  }).get("mika")!;
  const weeks = weeklyCounts(
    stories,
    Date.parse("2026-12-05T00:00:00Z"),
    Date.parse("2026-12-15T00:00:00Z"),
  );
  assert.deepEqual(weeks, [
    { weekStart: "2026-11-30", translation: 1, creative: 0 },
    { weekStart: "2026-12-07", translation: 0, creative: 1 },
    { weekStart: "2026-12-14", translation: 0, creative: 0 },
  ]);
});

test("학원이 없는 학생은 기타에 넣고 학원 안에서는 글이 많은 순이다", () => {
  const students = [
    student("mika", "미카", "trinity"),
    student("nagisa", "나기사", "trinity"),
    student("ein", "아인", null),
  ];
  const stories = storiesByStudent({
    translation: [group("a", "2026-12-01T00:00:00Z", ["mika"])],
    creative: [],
  });
  assert.deepEqual(
    groupBySchool(students, stories).map(({ id, students }) => [id, students.map((s) => s.id)]),
    [["trinity", ["mika", "nagisa"]], ["others", ["ein"]]],
  );
});

test("이름의 일부로 학생을 찾고 총학과 칼학을 가른다", () => {
  const students = [
    student("student-council-president", "총학생회장", "federal"),
    student("kal-student-council-president", "칼학생회장", "federal"),
  ];
  const ids = (query: string) => findStudents(students, query).map((s) => s.id);
  assert.deepEqual(ids("총학"), ["student-council-president"]);
  assert.deepEqual(ids("칼학"), ["kal-student-council-president"]);
  assert.equal(ids(" ").length, 2);
  assert.deepEqual(ids("없음"), []);
});

test("명부 주소는 학생을 담고 다른 탭으로 가면 지운다", () => {
  const search = searchForStudents("mika");
  assert.equal(search, "?tab=students&student=mika");
  assert.equal(isStudentsTabFromSearch(search), true);
  assert.equal(studentFromSearch(search), "mika");
  assert.equal(searchForTab(search, "creative"), "?tab=creative");
  assert.equal(searchForTab(search, "students"), "?tab=students");
  assert.equal(boardFromSearch(searchForTab(search, "translation")), "translation");
});

test("전체 목록 주소는 첫 화면과 다르고 다른 탭으로 가면 지운다", () => {
  const search = searchForAllStudents();
  assert.equal(isStudentsTabFromSearch(search), true);
  assert.equal(isAllStudentsFromSearch(search), true);
  assert.equal(isAllStudentsFromSearch(searchForStudents()), false);
  assert.equal(searchForTab(search, "creative"), "?tab=creative");
});

test("편수가 같으면 같은 순위로 본다", () => {
  const stories = storiesByStudent({
    translation: [
      group("a", "2026-12-01T00:00:00Z", ["mika", "hina", "aru"]),
      group("b", "2026-12-02T00:00:00Z", ["mika"]),
    ],
    creative: [],
  });
  assert.equal(storyRank("mika", stories), 1);
  assert.equal(storyRank("hina", stories), 2);
  assert.equal(storyRank("aru", stories), 2);
  assert.equal(storyRank("nobody", stories), 4);
});

test("이름이 정확히 같으면 다른 학생이 함께 걸려도 그 학생으로 본다", () => {
  const mika = student("mika", "미카", "trinity");
  const sumika = student("sumika", "스미카", "odyssey");
  const match = (query: string) =>
    certainMatch(findStudents([sumika, mika], query), query);
  assert.equal(match("미카"), mika);
  assert.equal(match("스미"), sumika);
  assert.equal(match("카"), null);
});

test("성은 전체 이름을 다 적었을 때만 찾는다", () => {
  const mika = { ...student("mika", "미카", "trinity"), familyName: "미소노" };
  const neru = { ...student("neru", "네루", "millennium"), familyName: "미카모" };
  const ids = (query: string) => findStudents([neru, mika], query).map((s) => s.id);
  assert.deepEqual(ids("미카"), ["mika"]);
  assert.deepEqual(ids("미카모"), []);
  assert.deepEqual(ids("미카모 네루"), ["neru"]);
  assert.deepEqual(ids("미소노미카"), ["mika"]);
});

test("퀴즈 주소는 학생을 담고 프로필 주소와 다르다", () => {
  const search = searchForStudentQuiz("mika");
  assert.equal(studentFromSearch(search), "mika");
  assert.equal(isStudentQuizFromSearch(search), true);
  assert.equal(isStudentQuizFromSearch(searchForStudents("mika")), false);
  assert.equal(searchForTab(search, "creative"), "?tab=creative");
});

test("고르지 않고 푸는 퀴즈 주소는 학생 탭과 다르고 다른 탭으로 가면 지운다", () => {
  const search = searchForQuiz();
  assert.equal(search, "?tab=quiz");
  assert.equal(isQuizFromSearch(search), true);
  assert.equal(isStudentsTabFromSearch(search), false);
  assert.equal(searchForTab(search, "creative"), "?tab=creative");
  assert.equal(searchForTab(search, "translation"), "");
});

test("퀴즈 상대는 편수가 다른 학생에서 뽑고 바로 앞 상대는 피한다", () => {
  const stories = storiesByStudent({
    translation: [
      group("a", "2026-12-01T00:00:00Z", ["mika", "hina", "aru", "neru"]),
      group("b", "2026-12-02T00:00:00Z", ["mika", "hina"]),
    ],
    creative: [],
  });
  const picks = (previous: string | null) =>
    [0, 0.4, 0.99].map((value) => pickRival("mika", stories, previous, () => value));
  assert.deepEqual([...new Set(picks(null))].sort(), ["aru", "neru"]);
  assert.deepEqual([...new Set(picks("aru"))], ["neru"]);
  assert.equal(pickRival("nobody", stories, null, () => 0), null);
});

// s0이 가장 많고 뒤로 갈수록 한 편씩 적다.
function rankedStories(studentCount: number) {
  const translation = Array.from({ length: studentCount }, (_, index) =>
    Array.from({ length: studentCount - index }, (_, story) =>
      group(`${index}-${story}`, "2026-12-01T00:00:00Z", [`s${index}`]),
    ),
  ).flat();
  return storiesByStudent({ translation, creative: [] });
}

test("퀴즈는 편수가 많은 쪽이 정답이다", () => {
  const stories = rankedStories(2);
  const pair = [student("s0", "가", null), student("s1", "나", null)];
  const countOf = (id: string) => stories.get(id)!.length;
  assert.equal(quizVerdict(pair, countOf, "s0"), "정답이에요!");
  assert.equal(quizVerdict(pair, countOf, "s1"), "아쉬워요! 반대쪽이었어요.");
});

test("덱을 다 쓸 때까지 같은 학생이 다시 나오지 않는다", () => {
  // 세 편이 안 되는 s30·s31은 빠지고 30명이 남는다.
  const source = { stories: rankedStories(32), random: Math.random };
  let round = startRound(source, [])!;
  const ids = [round.leftId, round.rightId];
  for (let count = 0; count < 28; count += 1) {
    const next = nextRound(round, source, 0)!;
    // 누가 많았든 오른쪽 학생이 왼쪽으로 간다.
    assert.equal(next.leftId, round.rightId);
    ids.push(next.rightId);
    round = next;
  }
  assert.equal(new Set(ids).size, 30);
  assert.deepEqual(round.deck, []);
  const again = nextRound(round, source, 0)!;
  assert.notEqual(again.rightId, again.leftId);
  assert.equal(again.deck.length, 29);
});

test("다시 도전해도 남은 덱을 이어 쓴다", () => {
  const source = { stories: rankedStories(12), random: Math.random };
  const first = startRound(source, [])!;
  const second = startRound(source, first.deck)!;
  const ids = [first.leftId, first.rightId, second.leftId, second.rightId];
  assert.equal(new Set(ids).size, 4);
});

test("연속으로 맞힐수록 편수가 비슷한 학생과 붙인다", () => {
  // s0이 40편이고 한 편씩 줄어든다. 왼쪽은 20편인 s20이다.
  const stories = rankedStories(40);
  const source = { stories, random: Math.random };
  const deck = Array.from({ length: 38 }, (_, index) => `s${index}`).filter((id) => id !== "s20");
  const ratioAt = (streak: number) => {
    const round = nextRound({ leftId: "s0", rightId: "s20", deck }, source, streak)!;
    const count = stories.get(round.rightId)!.length;
    return Math.max(count, 20) / Math.min(count, 20);
  };
  assert.ok(ratioAt(0) >= 2);
  assert.ok(ratioAt(3) >= 1.5 && ratioAt(3) <= 3);
  assert.ok(ratioAt(6) >= 1.2 && ratioAt(6) <= 2);
  assert.ok(ratioAt(10) <= 1.5);
  // 맞는 상대가 덱에 없으면 덱을 새로 섞지 않고 가장 가까운 학생을 쓴다.
  const far = { leftId: "s0", rightId: "s20", deck: ["s37", "s35"] };
  assert.equal(nextRound(far, source, 10)?.rightId, "s35");
});

test("편수가 같은 둘이나 세 편이 안 되는 학생은 문제로 내지 않는다", () => {
  const posts = (id: string, count: number) =>
    Array.from({ length: count }, (_, i) => group(`${id}${i}`, "2026-12-01T00:00:00Z", [id]));
  const roundOf = (...groups: PostGroup[]) =>
    startRound(
      { stories: storiesByStudent({ translation: groups, creative: [] }), random: Math.random },
      [],
    );
  const pair = roundOf(...posts("mika", 3), ...posts("hina", 4), ...posts("aru", 2))!;
  assert.deepEqual([pair.leftId, pair.rightId].sort(), ["hina", "mika"]);
  assert.equal(roundOf(...posts("mika", 3), ...posts("hina", 3)), null);
  assert.equal(roundOf(), null);
});

test("연속 정답이 최고 기록을 넘을 때만 기록을 바꾼다", () => {
  const first = addCorrect(startScore(1));
  assert.deepEqual(first, { streak: 1, best: 1, isNewBest: false });
  assert.deepEqual(addCorrect(first), { streak: 2, best: 2, isNewBest: true });
  assert.deepEqual(startScore(2), { streak: 0, best: 2, isNewBest: false });
});

test("저장한 최고 기록은 더 높을 때만 바꾸고 깨진 값은 0으로 본다", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
  assert.equal(readBest(storage), 0);
  saveBest(storage, 5);
  saveBest(storage, 3);
  assert.equal(readBest(storage), 5);
  assert.equal(readBest({ getItem: () => "abc" }), 0);
  assert.equal(readBest({ getItem: () => "-2" }), 0);
});
