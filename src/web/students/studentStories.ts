import type { Character } from "../../characters/characterList.ts";
import { schoolNames } from "../../recap/schools.ts";
import type { Board } from "../../shared/boards.ts";
import type { PostGroup } from "../groupPosts.ts";

// 묶음 하나를 이야기 한 편으로 센다. 양쪽 사이트에 올라온 같은 글을 두 번 세지 않는다.
export type Story = PostGroup & { board: Board };

export type StoriesByStudent = Map<string, Story[]>;

// 학생마다 이야기를 최신순으로 모은다.
export function storiesByStudent(groups: Record<Board, PostGroup[]>): StoriesByStudent {
  const stories: Story[] = (Object.keys(groups) as Board[])
    .flatMap((board) => groups[board].map((group) => ({ ...group, board })))
    .sort((a, b) => b.publishedAt - a.publishedAt);
  const byStudent: StoriesByStudent = new Map();
  for (const story of stories) {
    for (const badge of story.badges) {
      if (badge.kind !== "character") continue;
      const list = byStudent.get(badge.id);
      if (list) list.push(story);
      else byStudent.set(badge.id, [story]);
    }
  }
  return byStudent;
}

export type Ranked = { id: string; name: string; count: number };

export type StudentProfile = {
  counts: Record<Board, number>;
  popular: Story[];
  recent: Story[];
  friends: Ranked[];
  artists: Ranked[];
};

const storyListSize = 5;
const rankedListSize = 6;

function recommendations(story: Story): number {
  return Math.max(...story.posts.map((post) => post.recommendCount ?? 0));
}

function countRanked(items: { id: string; name: string }[]): Ranked[] {
  const ranked = new Map<string, Ranked>();
  for (const { id, name } of items) {
    const found = ranked.get(id);
    if (found) found.count += 1;
    else ranked.set(id, { id, name, count: 1 });
  }
  return [...ranked.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ko"))
    .slice(0, rankedListSize);
}

export function studentProfile(studentId: string, stories: Story[]): StudentProfile {
  const counts: Record<Board, number> = { translation: 0, creative: 0 };
  for (const story of stories) counts[story.board] += 1;
  return {
    counts,
    popular: stories
      .filter((story) => recommendations(story) > 0)
      .sort((a, b) => recommendations(b) - recommendations(a))
      .slice(0, storyListSize),
    recent: stories.slice(0, storyListSize),
    friends: countRanked(
      stories.flatMap((story) =>
        story.badges.filter((badge) => badge.kind === "character" && badge.id !== studentId),
      ),
    ),
    artists: countRanked(
      stories.flatMap((story) => story.artists.map(({ key, name }) => ({ id: key, name }))),
    ),
  };
}

export type WeekCount = { weekStart: string } & Record<Board, number>;

const dayMs = 24 * 60 * 60_000;
const koreanOffsetMs = 9 * 60 * 60_000;

// 한국 시각으로 그 주 월요일이다.
function weekStartOf(time: number): string {
  const korean = new Date(time + koreanOffsetMs);
  const daysFromMonday = (korean.getUTCDay() + 6) % 7;
  return new Date(korean.getTime() - daysFromMonday * dayMs).toISOString().slice(0, 10);
}

// 글이 없던 주도 0으로 채워야 뜸했던 때가 그래프에 드러난다.
export function weeklyCounts(stories: Story[], from: number, now: number): WeekCount[] {
  const weeks = new Map<string, WeekCount>();
  const lastWeek = weekStartOf(now);
  for (let time = from; weekStartOf(time) <= lastWeek; time += 7 * dayMs) {
    const weekStart = weekStartOf(time);
    weeks.set(weekStart, { weekStart, translation: 0, creative: 0 });
  }
  for (const story of stories) {
    const week = weeks.get(weekStartOf(story.publishedAt));
    if (week) week[story.board] += 1;
  }
  return [...weeks.values()];
}

// 이야기가 많은 순으로 몇 번째인지다. 편수가 같으면 같은 순위다.
export function storyRank(studentId: string, stories: StoriesByStudent): number {
  const own = stories.get(studentId)?.length ?? 0;
  return 1 + [...stories.values()].filter((list) => list.length > own).length;
}

export function sortByStories(students: Character[], stories: StoriesByStudent): Character[] {
  const storyCount = (student: Character) => stories.get(student.id)?.length ?? 0;
  return [...students].sort(
    (a, b) => storyCount(b) - storyCount(a) || a.name.localeCompare(b.name, "ko"),
  );
}

export type School = { id: string; students: Character[] };

const otherSchool = "others";

// 학원은 정해 둔 순서로, 학생은 이야기가 많은 순으로 늘어놓는다.
export function groupBySchool(students: Character[], stories: StoriesByStudent): School[] {
  const sorted = sortByStories(students, stories);
  return Object.keys(schoolNames)
    .map((id) => ({
      id,
      students: sorted.filter((student) => (student.school ?? otherSchool) === id),
    }))
    .filter((school) => school.students.length > 0);
}

const searchText = (text: string) => text.replace(/\s/g, "").toLowerCase();

// 이름으로만 찾는다. 성은 '미소노 미카'처럼 전체 이름을 다 적었을 때만 본다.
// 성의 일부까지 보면 '미카'에 미카모 네루가 걸린다.
export function findStudents(students: Character[], query: string): Character[] {
  const needle = searchText(query);
  if (needle === "") return students;
  return students.filter(
    ({ name, familyName }) =>
      searchText(name).includes(needle) ||
      (familyName !== null && searchText(familyName + name) === needle),
  );
}

// 이름을 정확히 적었으면 그 학생이다. '미카'가 스미카·우미카에도 걸려 하나로 좁혀지지 않기 때문이다.
// 그래도 여럿이면 누구를 말하는지 몰라 null이다.
export function certainMatch(matches: Character[], query: string): Character | null {
  const exact = matches.filter((student) => student.name === query.trim());
  if (exact.length === 1) return exact[0];
  if (matches.length === 1) return matches[0];
  return null;
}

// 편수가 비슷해야 고민이 된다. 가까운 학생 중 이만큼에서 뽑는다.
const rivalPoolSize = 12;

// 퀴즈에서 견줄 학생을 뽑는다. 편수가 같으면 답이 없으므로 뺀다.
// 글이 없는 학생은 문제가 되지 않아 null이다.
export function pickRival(
  studentId: string,
  stories: StoriesByStudent,
  previousRivalId: string | null,
  random: () => number,
): string | null {
  const own = stories.get(studentId)?.length ?? 0;
  if (own === 0) return null;
  const pool = [...stories]
    .map(([id, list]) => ({ id, gap: Math.abs(list.length - own) }))
    .filter(({ id, gap }) => gap > 0 && id !== previousRivalId)
    .sort((a, b) => a.gap - b.gap)
    .slice(0, rivalPoolSize);
  if (pool.length === 0) return null;
  return pool[Math.floor(random() * pool.length)].id;
}
