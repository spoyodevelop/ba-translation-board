import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  characterAliases,
  characters,
} from "../src/characters/characterList.ts";
import { clubs } from "../src/characters/clubList.ts";
import { createBadgeMatcher } from "../src/characters/matchBadges.ts";
import { titleWords } from "../src/characters/titleWords.ts";
import { openTursoDatabase } from "../src/database/connection.ts";
import { mergePostGroups } from "../src/grouping/postGroups.ts";
import { schoolDisplayName } from "../src/recap/schools.ts";
import type {
  CharacterSpotlight,
  DuoItem,
  MonthlyHighlight,
  RankedItem,
  RecapSummary,
  VisitIndex,
} from "../src/recap/types.ts";
import type { Post } from "../src/shared/post.ts";
import { artistIdentity } from "../src/sources/originalArtists.ts";

// 운영 DB의 최근 3개월 데이터를 집계해 정적 연말 결산 JSON(summary.json, visit-index.json)을 만든다.
// 읽기 전용 토큰만 사용하며, 원문 제목·작성자 닉네임·URL은 공개 JSON에 남기지 않는다.

type PostRow = Omit<Post, "duplicateGroupId"> & {
  board: "translation" | "creative";
  timestamp: number;
};

type StoryBundle = {
  key: string;
  board: "translation" | "creative";
  earliestAt: number;
  postIds: string[];
  charIds: Set<string>;
  clubIds: Set<string>;
  artistKeys: Set<string>;
};

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const OUTPUT_DIR = path.resolve(process.cwd(), "public/recap-2026");

function kstDateString(timestamp: number): string {
  return new Date(timestamp + KST_OFFSET_MS).toISOString().slice(0, 10);
}

function kstMonthString(timestamp: number): string {
  return new Date(timestamp + KST_OFFSET_MS).toISOString().slice(0, 7);
}

function kstWeekMonday(timestamp: number): string {
  const kst = new Date(timestamp + KST_OFFSET_MS);
  const day = kst.getUTCDay();
  const offsetDays = (day === 0 ? -6 : 1) - day;
  return new Date(kst.getTime() + offsetDays * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

function kstHour(timestamp: number): number {
  return new Date(timestamp + KST_OFFSET_MS).getUTCHours();
}

function monthLabel(ym: string): string {
  const [year, month] = ym.split("-");
  return `${year}년 ${Number(month)}월`;
}

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error("TURSO_DATABASE_URL을 설정하세요.");
  const client = openTursoDatabase({
    url,
    authToken: process.env.TURSO_READ_TOKEN,
  });

  try {
    const [postsResult, edgesResult, artistsResult] = await Promise.all([
      client.execute(
        "SELECT id, board, source, source_id, title, url, author, published_at FROM posts",
      ),
      client.execute(
        "SELECT first_post_id, second_post_id FROM automatic_matches",
      ),
      client.execute(`
        SELECT ps.post_id, aa.platform, aa.artist_id, aa.artist_name, pp.x_handle
        FROM post_sources ps
        JOIN artwork_artists aa
          ON aa.platform = ps.platform AND aa.original_id = ps.original_id
        LEFT JOIN pixiv_profiles pp
          ON aa.platform = 'pixiv' AND pp.user_id = aa.artist_id
        WHERE aa.status = 'found' AND aa.artist_id IS NOT NULL
      `),
    ]);

    const rows: PostRow[] = postsResult.rows.map((row) => ({
      id: String(row.id),
      board: row.board === "creative" ? "creative" : "translation",
      source: row.source === "dc" ? "dc" : "arca",
      sourceId: String(row.source_id),
      title: String(row.title),
      url: String(row.url),
      author: row.author === null ? null : String(row.author),
      publishedAt: new Date(Number(row.published_at)).toISOString(),
      timestamp: Number(row.published_at),
    }));

    const edges = edgesResult.rows.map((row) => ({
      firstId: String(row.first_post_id),
      secondId: String(row.second_post_id),
    }));

    const artistNameByKey = new Map<string, string>();
    const artistsByPostId = new Map<string, Set<string>>();
    for (const row of artistsResult.rows) {
      const identity = artistIdentity({
        platform: row.platform === "pixiv" ? "pixiv" : "x",
        artistId: String(row.artist_id),
        artistName: row.artist_name === null ? null : String(row.artist_name),
        xHandle: row.x_handle === null ? null : String(row.x_handle),
      });
      if (!artistNameByKey.has(identity.key)) {
        artistNameByKey.set(identity.key, identity.name);
      }
      const postId = String(row.post_id);
      let set = artistsByPostId.get(postId);
      if (!set) {
        set = new Set();
        artistsByPostId.set(postId, set);
      }
      set.add(identity.key);
    }

    const matchBadge = createBadgeMatcher({
      characters,
      aliases: characterAliases,
      clubs,
      words: titleWords,
    });
    const charById = new Map(characters.map((c) => [c.id, c]));
    const clubById = new Map(clubs.map((c) => [c.id, c]));

    const merged = mergePostGroups(rows, edges);
    const rowById = new Map(rows.map((r) => [r.id, r]));

    // 같은 작품을 양쪽 커뮤니티에 올린 묶음은 하나의 이야기로 센다.
    const bundles = new Map<string, StoryBundle>();
    const bundleKeyByPostId = new Map<string, string>();

    for (const item of merged) {
      const row = rowById.get(item.id)!;
      const key = `${row.board === "translation" ? "t" : "c"}:${item.duplicateGroupId || item.id}`;
      bundleKeyByPostId.set(row.id, key);
      let bundle = bundles.get(key);
      if (!bundle) {
        bundle = {
          key,
          board: row.board,
          earliestAt: row.timestamp,
          postIds: [],
          charIds: new Set(),
          clubIds: new Set(),
          artistKeys: new Set(),
        };
        bundles.set(key, bundle);
      }
      bundle.postIds.push(row.id);
      if (row.timestamp < bundle.earliestAt) bundle.earliestAt = row.timestamp;
      const matched = matchBadge(row.title);
      for (const cid of matched.characterIds) bundle.charIds.add(cid);
      for (const clid of matched.clubIds) bundle.clubIds.add(clid);
      const postArtists = artistsByPostId.get(row.id);
      if (postArtists) {
        for (const aKey of postArtists) bundle.artistKeys.add(aKey);
      }
    }

    // 기간 및 시간대 집계
    let minTs = Infinity;
    let maxTs = -Infinity;
    let minCreativeTs = Infinity;
    const hourlyTranslation = Array<number>(24).fill(0);
    const hourlyCreative = Array<number>(24).fill(0);

    for (const row of rows) {
      if (row.timestamp < minTs) minTs = row.timestamp;
      if (row.timestamp > maxTs) maxTs = row.timestamp;
      if (row.board === "creative" && row.timestamp < minCreativeTs) {
        minCreativeTs = row.timestamp;
      }
      const hour = kstHour(row.timestamp);
      if (row.board === "translation") hourlyTranslation[hour] += 1;
      else hourlyCreative[hour] += 1;
    }

    // 캐릭터·월별·학원·단짝·동아리 집계
    const overallCharCounts = new Map<string, number>();
    const trCharCounts = new Map<string, number>();
    const crCharCounts = new Map<string, number>();
    const monthTotals = new Map<string, number>();
    const monthCharCounts = new Map<string, Map<string, number>>();
    const schoolCounts = new Map<string, number>();
    const clubCounts = new Map<string, number>();
    const duoCounts = new Map<string, { a: string; b: string; count: number }>();

    // 학생별 스포트라이트용 세부 집계
    const charWeekCounts = new Map<string, Map<string, number>>();
    const charFriendCounts = new Map<string, Map<string, number>>();
    const charArtistCounts = new Map<string, Map<string, number>>();

    let translationStories = 0;
    let creativeStories = 0;

    for (const bundle of bundles.values()) {
      if (bundle.board === "translation") translationStories += 1;
      else creativeStories += 1;

      const ym = kstMonthString(bundle.earliestAt);
      monthTotals.set(ym, (monthTotals.get(ym) ?? 0) + 1);
      let mChars = monthCharCounts.get(ym);
      if (!mChars) {
        mChars = new Map();
        monthCharCounts.set(ym, mChars);
      }

      const weekStart = kstWeekMonday(bundle.earliestAt);
      const cids = [...bundle.charIds].sort();
      const schoolsInStory = new Set<string>();

      for (const cid of cids) {
        overallCharCounts.set(cid, (overallCharCounts.get(cid) ?? 0) + 1);
        mChars.set(cid, (mChars.get(cid) ?? 0) + 1);
        if (bundle.board === "translation") {
          trCharCounts.set(cid, (trCharCounts.get(cid) ?? 0) + 1);
        } else {
          crCharCounts.set(cid, (crCharCounts.get(cid) ?? 0) + 1);
        }

        const school = charById.get(cid)?.school;
        if (school) schoolsInStory.add(school);

        let wMap = charWeekCounts.get(cid);
        if (!wMap) {
          wMap = new Map();
          charWeekCounts.set(cid, wMap);
        }
        wMap.set(weekStart, (wMap.get(weekStart) ?? 0) + 1);

        if (bundle.artistKeys.size > 0) {
          let aMap = charArtistCounts.get(cid);
          if (!aMap) {
            aMap = new Map();
            charArtistCounts.set(cid, aMap);
          }
          for (const aKey of bundle.artistKeys) {
            aMap.set(aKey, (aMap.get(aKey) ?? 0) + 1);
          }
        }
      }

      for (const school of schoolsInStory) {
        schoolCounts.set(school, (schoolCounts.get(school) ?? 0) + 1);
      }

      for (const clid of bundle.clubIds) {
        clubCounts.set(clid, (clubCounts.get(clid) ?? 0) + 1);
      }

      for (let i = 0; i < cids.length; i++) {
        for (let j = i + 1; j < cids.length; j++) {
          const a = cids[i];
          const b = cids[j];
          const key = `${a}|${b}`;
          const existing = duoCounts.get(key);
          if (existing) existing.count += 1;
          else duoCounts.set(key, { a, b, count: 1 });

          for (const [self, other] of [
            [a, b],
            [b, a],
          ]) {
            let fMap = charFriendCounts.get(self);
            if (!fMap) {
              fMap = new Map();
              charFriendCounts.set(self, fMap);
            }
            fMap.set(other, (fMap.get(other) ?? 0) + 1);
          }
        }
      }
    }

    const toRankedCharacters = (counts: Map<string, number>, limit: number): RankedItem[] =>
      [...counts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, limit)
        .map(([id, count]) => {
          const c = charById.get(id)!;
          return { id, name: c.name, count, school: c.school };
        });

    const overallSorted = [...overallCharCounts.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    );
    const rankByCharId = new Map<string, number>();
    overallSorted.forEach(([id], index) => rankByCharId.set(id, index + 1));

    const characterSpotlights: Record<string, CharacterSpotlight> = {};
    for (const [id, totalCount] of overallSorted) {
      const c = charById.get(id)!;
      const wMap = charWeekCounts.get(id);
      let peakWeek: CharacterSpotlight["peakWeek"] = null;
      if (wMap && wMap.size > 0) {
        const [weekStart, count] = [...wMap.entries()].sort(
          (a, b) => b[1] - a[1] || b[0].localeCompare(a[0]),
        )[0];
        peakWeek = { weekStart, count };
      }

      const fMap = charFriendCounts.get(id);
      const friends = fMap
        ? [...fMap.entries()]
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .slice(0, 3)
            .map(([fid, count]) => ({
              id: fid,
              name: charById.get(fid)?.name ?? fid,
              count,
            }))
        : [];

      const aMap = charArtistCounts.get(id);
      const artists = aMap
        ? [...aMap.entries()]
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .slice(0, 3)
            .map(([key, works]) => ({
              key,
              name: artistNameByKey.get(key) ?? key,
              works,
            }))
        : [];

      characterSpotlights[id] = {
        id,
        name: c.name,
        school: c.school,
        rank: rankByCharId.get(id)!,
        totalCount,
        translationCount: trCharCounts.get(id) ?? 0,
        creativeCount: crCharCounts.get(id) ?? 0,
        peakWeek,
        friends,
        artists,
      };
    }

    const monthly: MonthlyHighlight[] = [...monthTotals.keys()]
      .sort()
      .map((ym) => ({
        month: ym,
        label: monthLabel(ym),
        totalStories: monthTotals.get(ym) ?? 0,
        topCharacters: toRankedCharacters(monthCharCounts.get(ym) ?? new Map(), 5),
      }));

    const schoolsList = [...schoolCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([id, count]) => ({
        id,
        name: schoolDisplayName(id),
        count,
      }));

    const duos: DuoItem[] = [...duoCounts.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map(({ a, b, count }) => ({
        firstId: a,
        firstName: charById.get(a)?.name ?? a,
        secondId: b,
        secondName: charById.get(b)?.name ?? b,
        count,
      }));

    const clubRanking: RankedItem[] = [...clubCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([id, count]) => ({
        id,
        name: clubById.get(id)?.name ?? id,
        count,
      }));

    const summary: RecapSummary = {
      generatedAt: new Date().toISOString(),
      period: {
        startDate: kstDateString(minTs),
        endDate: kstDateString(maxTs),
        creativeStartDate:
          minCreativeTs === Infinity ? kstDateString(minTs) : kstDateString(minCreativeTs),
      },
      totals: {
        stories: bundles.size,
        translationStories,
        creativeStories,
        posts: rows.length,
        matchedCharacters: overallCharCounts.size,
        unifiedArtists: artistNameByKey.size,
      },
      rankings: {
        overall: toRankedCharacters(overallCharCounts, 15),
        translation: toRankedCharacters(trCharCounts, 15),
        creative: toRankedCharacters(crCharCounts, 15),
      },
      monthly,
      schools: schoolsList,
      duos,
      clubs: clubRanking,
      hourly: {
        translation: hourlyTranslation,
        creative: hourlyCreative,
      },
      characterSpotlights,
    };

    // 브라우저 로컬 결산용 초경량 인덱스 생성
    const usedCharIds = [...overallCharCounts.keys()];
    const charIndexById = new Map(usedCharIds.map((id, idx) => [id, idx]));
    const indexCharacters = usedCharIds.map((id) => {
      const c = charById.get(id)!;
      return {
        id: c.id,
        name: c.name,
        school: c.school,
        globalRank: rankByCharId.get(id) ?? 999,
      };
    });

    const usedClubIds = [...clubCounts.keys()];
    const clubIndexById = new Map(usedClubIds.map((id, idx) => [id, idx]));
    const indexClubs = usedClubIds.map((id) => ({
      id,
      name: clubById.get(id)?.name ?? id,
    }));

    const usedArtistKeys = [...artistNameByKey.keys()];
    const artistIndexByKey = new Map(usedArtistKeys.map((key, idx) => [key, idx]));
    const indexArtists = usedArtistKeys.map((key) => ({
      key,
      name: artistNameByKey.get(key) ?? key,
    }));

    const indexMonths = [...monthTotals.keys()].sort();
    const monthIndexByYm = new Map(indexMonths.map((ym, idx) => [ym, idx]));

    const indexPosts: VisitIndex["posts"] = {};
    for (const row of rows) {
      const bKey = bundleKeyByPostId.get(row.id)!;
      const bundle = bundles.get(bKey)!;
      const mIdx = monthIndexByYm.get(kstMonthString(bundle.earliestAt)) ?? 0;
      const cIndices = [...bundle.charIds]
        .map((cid) => charIndexById.get(cid))
        .filter((n): n is number => n !== undefined);
      const clIndices = [...bundle.clubIds]
        .map((clid) => clubIndexById.get(clid))
        .filter((n): n is number => n !== undefined);
      const aIndices = [...bundle.artistKeys]
        .map((aKey) => artistIndexByKey.get(aKey))
        .filter((n): n is number => n !== undefined);
      indexPosts[row.id] = [
        bundle.board === "translation" ? 0 : 1,
        bKey,
        mIdx,
        cIndices,
        clIndices,
        aIndices,
      ];
    }

    const visitIndex: VisitIndex = {
      characters: indexCharacters,
      clubs: indexClubs,
      artists: indexArtists,
      months: indexMonths,
      posts: indexPosts,
    };

    await mkdir(OUTPUT_DIR, { recursive: true });
    const summaryJson = JSON.stringify(summary);
    const indexJson = JSON.stringify(visitIndex);
    await Promise.all([
      writeFile(path.join(OUTPUT_DIR, "summary.json"), summaryJson),
      writeFile(path.join(OUTPUT_DIR, "visit-index.json"), indexJson),
    ]);

    console.log(
      `Recap 2026 생성 완료: ${bundles.size}개 이야기 (${rows.length}개 글), ` +
        `summary.json ${(summaryJson.length / 1024).toFixed(1)}KB, ` +
        `visit-index.json ${(indexJson.length / 1024).toFixed(1)}KB`,
    );
  } finally {
    client.close();
  }
}

await main();
