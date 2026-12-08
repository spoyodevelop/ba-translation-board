import { schoolDisplayName } from "./schools.ts";
import type { VisitIndex } from "./types.ts";

export type PersonalCharacter = {
  id: string;
  name: string;
  school: string | null;
  globalRank: number;
  count: number;
};

export type PersonalSchool = {
  id: string;
  name: string;
  count: number;
  sharePct: number;
};

export type PersonalDuo = {
  firstId: string;
  firstName: string;
  secondId: string;
  secondName: string;
  count: number;
};

export type PersonalPersona = {
  badge: string;
  title: string;
  subtitle: string;
};

export type PersonalRecap = {
  matchedStories: number;
  translationRead: number;
  creativeRead: number;
  totalLocalVisits: number;
  uniqueCharactersMet: number;
  totalCatalogCharacters: number;
  topCharacters: PersonalCharacter[];
  hiddenGem: PersonalCharacter | null;
  schools: PersonalSchool[];
  topSchool: PersonalSchool | null;
  topDuos: PersonalDuo[];
  topClubs: { id: string; name: string; count: number }[];
  topArtists: { key: string; name: string; count: number }[];
  monthly: { month: string; label: string; count: number }[];
  busiestMonth: { month: string; label: string; count: number } | null;
  followedArtistCount: number;
  persona: PersonalPersona;
};

function shortMonthLabel(ym: string): string {
  const month = Number(ym.split("-")[1]);
  return `${month}월`;
}

// 각자 반올림하면 합이 99나 101이 되므로, 버린 소수점이 큰 순서로 1씩 더해 합을 정확히 100으로 맞춘다.
export function percentagesSummingTo100(counts: number[]): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return counts.map(() => 0);
  const raw = counts.map((count) => (count / total) * 100);
  const result = raw.map(Math.floor);
  let remaining = 100 - result.reduce((a, b) => a + b, 0);
  const byRemainder = raw
    .map((value, i) => ({ i, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.i - b.i);
  for (const { i } of byRemainder) {
    if (remaining <= 0) break;
    result[i] += 1;
    remaining -= 1;
  }
  return result;
}

function buildPersona(input: {
  matchedStories: number;
  translationRead: number;
  creativeRead: number;
  uniqueCharactersMet: number;
  topCharacter: PersonalCharacter | null;
  topSchool: PersonalSchool | null;
  // 화면의 비율은 상위 학원끼리 나눈 값이라, 단골 판정은 전체 학원 대비 몫으로 따로 본다.
  topSchoolShareOfAll: number;
}): PersonalPersona {
  const {
    matchedStories,
    translationRead,
    creativeRead,
    uniqueCharactersMet,
    topCharacter,
    topSchool,
    topSchoolShareOfAll,
  } = input;

  if (matchedStories === 0) {
    return {
      badge: "NEW ARCHIVE",
      title: "첫 페이지를 앞둔 선생님",
      subtitle: "이야기를 열어보면 나만의 키보토스 기록이 시작돼요.",
    };
  }

  const trRatio = translationRead / matchedStories;
  const crRatio = creativeRead / matchedStories;

  if (
    topCharacter &&
    topCharacter.count >= 5 &&
    topCharacter.count / matchedStories >= 0.14
  ) {
    return {
      badge: "DEDICATED SENSEI",
      title: `${topCharacter.name} 전담 담당 선생님`,
      subtitle: `열어본 이야기 중 ${topCharacter.name}의 소식을 유독 애정 있게 챙겨 보셨어요.`,
    };
  }

  if (matchedStories >= 150) {
    return {
      badge: "MASTER ARCHIVIST",
      title: "키보토스 전설의 도서관장",
      subtitle: `총 ${uniqueCharactersMet}명의 학생 이야기를 두루 섭렵한 열정적인 독자예요.`,
    };
  }

  if (trRatio >= 0.8 && translationRead >= 5) {
    return {
      badge: "TRANSLATION SCOUT",
      title: "실시간 핫산 순찰대 선생님",
      subtitle: "새로 올라오는 해외 만화와 번역 소식을 빠짐없이 챙겨 보셨어요.",
    };
  }

  if (crRatio >= 0.8 && creativeRead >= 5) {
    return {
      badge: "CREATIVE SUPPORTER",
      title: "키보토스 창작 응원단 선생님",
      subtitle: "다양한 창작자분들의 이야기를 꾸준히 응원하며 읽어 주셨어요.",
    };
  }

  if (topSchool && topSchoolShareOfAll >= 0.3 && matchedStories >= 10) {
    return {
      badge: "ACADEMY REGULAR",
      title: `${topSchool.name} 단골 선생님`,
      subtitle: `${topSchool.name} 학생들의 일상을 가장 가까이에서 지켜봐 주셨어요.`,
    };
  }

  return {
    badge: "ALL-ROUNDER",
    title: "번역과 창작을 넘나드는 선생님",
    subtitle: `${uniqueCharactersMet}명의 학생 이야기를 골고루 즐기며 키보토스를 누비셨어요.`,
  };
}

export function computePersonalRecap(
  visitedPostIds: ReadonlySet<string>,
  followedArtistCount: number,
  index: VisitIndex,
): PersonalRecap {
  const seenBundles = new Set<string>();
  let translationRead = 0;
  let creativeRead = 0;
  const charCounts = new Map<number, number>();
  const schoolCounts = new Map<string, number>();
  const clubCounts = new Map<number, number>();
  const artistCounts = new Map<number, number>();
  const duoCounts = new Map<string, { a: number; b: number; count: number }>();
  const monthCounts = Array<number>(index.months.length).fill(0);

  for (const postId of visitedPostIds) {
    const entry = index.posts[postId];
    if (!entry) continue;
    const [boardCode, bundleKey, monthIdx, charIndices, clubIndices, artistIndices] = entry;
    if (seenBundles.has(bundleKey)) continue;
    seenBundles.add(bundleKey);

    if (boardCode === 0) translationRead += 1;
    else creativeRead += 1;
    if (monthIdx >= 0 && monthIdx < monthCounts.length) {
      monthCounts[monthIdx] += 1;
    }

    const schoolsInStory = new Set<string>();
    const sortedChars = [...charIndices].sort((a, b) => a - b);
    for (const ci of sortedChars) {
      charCounts.set(ci, (charCounts.get(ci) ?? 0) + 1);
      const school = index.characters[ci]?.school;
      if (school) schoolsInStory.add(school);
    }
    for (let i = 0; i < sortedChars.length; i++) {
      for (let j = i + 1; j < sortedChars.length; j++) {
        const a = sortedChars[i];
        const b = sortedChars[j];
        const key = `${a}:${b}`;
        const existing = duoCounts.get(key);
        if (existing) existing.count += 1;
        else duoCounts.set(key, { a, b, count: 1 });
      }
    }
    for (const school of schoolsInStory) {
      schoolCounts.set(school, (schoolCounts.get(school) ?? 0) + 1);
    }
    for (const cli of clubIndices) {
      clubCounts.set(cli, (clubCounts.get(cli) ?? 0) + 1);
    }
    for (const ai of artistIndices) {
      artistCounts.set(ai, (artistCounts.get(ai) ?? 0) + 1);
    }
  }

  const allSortedChars: PersonalCharacter[] = [...charCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .map(([ci, count]) => {
      const char = index.characters[ci];
      return {
        id: char.id,
        name: char.name,
        school: char.school,
        globalRank: char.globalRank,
        count,
      };
    });

  const topCharacters = allSortedChars.slice(0, 6);
  const hiddenGem =
    allSortedChars.find((c) => c.globalRank > 10 && c.count >= 2) ?? null;

  const totalSchoolMentions = [...schoolCounts.values()].reduce((a, b) => a + b, 0);
  const shownSchools = [...schoolCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5);
  const shownSharePcts = percentagesSummingTo100(shownSchools.map(([, count]) => count));
  const schools: PersonalSchool[] = shownSchools.map(([id, count], i) => ({
    id,
    name: schoolDisplayName(id),
    count,
    sharePct: shownSharePcts[i],
  }));
  const topSchool = schools[0] ?? null;
  const topSchoolShareOfAll =
    topSchool && totalSchoolMentions > 0 ? topSchool.count / totalSchoolMentions : 0;

  const topDuos: PersonalDuo[] = [...duoCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map(({ a, b, count }) => ({
      firstId: index.characters[a].id,
      firstName: index.characters[a].name,
      secondId: index.characters[b].id,
      secondName: index.characters[b].name,
      count,
    }));

  const topClubs = [...clubCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, 4)
    .map(([cli, count]) => ({
      id: index.clubs[cli].id,
      name: index.clubs[cli].name,
      count,
    }));

  const topArtists = [...artistCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, 5)
    .map(([ai, count]) => {
      const artist = index.artists[ai];
      return { key: artist.key, name: artist.name, count };
    });

  const monthly = index.months.map((ym, idx) => ({
    month: ym,
    label: shortMonthLabel(ym),
    count: monthCounts[idx],
  }));
  const busiestMonth =
    monthly.filter((m) => m.count > 0).sort((a, b) => b.count - a.count)[0] ?? null;

  const persona = buildPersona({
    matchedStories: seenBundles.size,
    translationRead,
    creativeRead,
    uniqueCharactersMet: charCounts.size,
    topCharacter: topCharacters[0] ?? null,
    topSchool,
    topSchoolShareOfAll,
  });

  return {
    matchedStories: seenBundles.size,
    translationRead,
    creativeRead,
    totalLocalVisits: visitedPostIds.size,
    uniqueCharactersMet: charCounts.size,
    totalCatalogCharacters: index.characters.length,
    topCharacters,
    hiddenGem,
    schools,
    topSchool,
    topDuos,
    topClubs,
    topArtists,
    monthly,
    busiestMonth,
    followedArtistCount,
    persona,
  };
}
