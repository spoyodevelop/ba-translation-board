import { useMemo } from "react";
import type { ReactNode } from "react";
import styled from "@emotion/styled";
import type { Character } from "../../characters/characterList.ts";
import { schoolDisplayName } from "../../recap/schools.ts";
import { boardConfigs } from "../../shared/boards.ts";
import type { Board } from "../../shared/boards.ts";
import { postRetentionMonths } from "../../shared/post.ts";
import { addressLink } from "../addressLink.ts";
import {
  searchForArtistFilter,
  searchForBadge,
  searchForBoard,
  searchForStudents,
} from "../boardAddress.ts";
import { CharacterThumb } from "../recap/CharacterThumb.tsx";
import { SchoolEmblem } from "../recap/SchoolEmblem.tsx";
import { colors } from "../theme";
import { withObjectParticle } from "./particles.ts";
import { StoryItem } from "./StoryItem";
import type { OpenStoryPost } from "./StoryItem";
import { studentProfile, weeklyCounts } from "./studentStories.ts";
import type { Story } from "./studentStories.ts";
import { WeeklyChart } from "./WeeklyChart";

const boards: Board[] = ["translation", "creative"];
// 좋아하는 학생이 하위권이라고 알려 줄 필요는 없다. 자랑할 만한 순위만 적는다.
const highestRanks = 30;
const oneWeekMs = 7 * 24 * 60 * 60_000;

const monthDay = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  timeZone: "Asia/Seoul",
});

type Props = {
  student: Character;
  stories: Story[];
  // 이야기가 많은 순으로 몇 번째인지다.
  rank: number;
  // 탭마다 가장 오래된 글의 시각이다. 글을 받지 못한 탭은 null이다.
  oldest: Record<Board, number | null>;
  visitedPostIds: Set<string>;
  onOpenPost: OpenStoryPost;
};

export function StudentProfileView({
  student,
  stories,
  rank,
  oldest,
  visitedPostIds,
  onOpenPost,
}: Props) {
  const profile = useMemo(() => studentProfile(student.id, stories), [student.id, stories]);
  const from = Math.min(...boards.map((board) => oldest[board] ?? Infinity));
  const weeks = useMemo(() => {
    if (!Number.isFinite(from)) return [];
    return weeklyCounts(stories, from, Date.now());
  }, [stories, from]);
  // 창작 수집을 나중에 시작해 앞쪽 주가 비어 있다. 인기가 없던 것으로 읽히지 않게 알린다.
  const creativeStartedLater = oldest.creative !== null && oldest.creative - from > oneWeekMs;

  function storyList(list: Story[]) {
    return (
      <Stories>
        {list.map((story) => (
          <StoryItem
            key={story.key}
            story={story}
            visitedPostIds={visitedPostIds}
            onOpenPost={onOpenPost}
          />
        ))}
      </Stories>
    );
  }

  let fullName = student.name;
  if (student.familyName) fullName = `${student.familyName} ${student.name}`;

  return (
    <article>
      <BackLink {...addressLink(searchForStudents())}>← 다른 학생 찾기</BackLink>
      <Identity>
        <CharacterThumb id={student.id} name={student.name} size={88} />
        <div>
          <SchoolTag>
            {student.school && <SchoolEmblem id={student.school} size={16} />}
            {schoolDisplayName(student.school)}
          </SchoolTag>
          <h2>{fullName}</h2>
        </div>
      </Identity>
      <Answer>
        {stories.length === 0 && `최근 ${postRetentionMonths}개월 글 제목에는 아직 안 나왔어요.`}
        {stories.length > 0 && (
          <>
            최근 {postRetentionMonths}개월간 <b>{stories.length.toLocaleString("ko-KR")}편</b>{" "}
            올라왔어요.
            {rank <= highestRanks && (
              <>
                {" "}
                전체 <b>{rank}위</b>예요.
              </>
            )}
          </>
        )}
      </Answer>
      <Counts>
        {boards.map((board) => (
          <a
            key={board}
            {...addressLink(
              searchForBadge(searchForBoard("", board), {
                kind: "character",
                id: student.id,
                name: student.name,
              }),
            )}
          >
            <span>{boardConfigs[board].label}</span>
            <strong>{profile.counts[board].toLocaleString("ko-KR")}편</strong>
            <small>모두 보기 →</small>
          </a>
        ))}
      </Counts>
      {stories.length > 0 && weeks.length > 0 && (
        <Section title="주별 글 수">
          <WeeklyChart weeks={weeks} />
          <Note>
            첫 주와 이번 주는 일부 날짜만 집계돼요.
            {creativeStartedLater &&
              ` 창작 글은 ${monthDay.format(oldest.creative!)}부터 모았어요.`}
          </Note>
        </Section>
      )}
      {profile.popular.length > 0 && (
        <Section title="추천 많은 글">{storyList(profile.popular)}</Section>
      )}
      {profile.recent.length > 0 && (
        <Section title="최근 글">{storyList(profile.recent)}</Section>
      )}
      {profile.friends.length > 0 && (
        <Section title="자주 같이 나온 학생">
          <Pills>
            {profile.friends.map((friend) => (
              <a key={friend.id} {...addressLink(searchForStudents(friend.id))}>
                <CharacterThumb id={friend.id} name={friend.name} size={28} />
                {friend.name} <small>{friend.count}편</small>
              </a>
            ))}
          </Pills>
        </Section>
      )}
      {profile.artists.length > 0 && (
        <Section title={`${withObjectParticle(student.name)} 자주 그린 작가`}>
          <Pills>
            {profile.artists.map((artist) => (
              <a
                key={artist.id}
                {...addressLink(searchForArtistFilter("", { kind: "artist", key: artist.id }))}
              >
                {artist.name} <small>{artist.count}편</small>
              </a>
            ))}
          </Pills>
          <Note>번역 글의 원작 출처 기준이에요.</Note>
        </Section>
      )}
    </article>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SectionBox>
      <h3>{title}</h3>
      {children}
    </SectionBox>
  );
}

const BackLink = styled.a`
  color: ${colors.accent};
  font-size: 14px;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

const Identity = styled.div`
  display: flex;
  align-items: center;
  gap: 18px;
  margin: 18px 0;

  h2 {
    margin: 4px 0 0;
    color: ${colors.textStrong};
    font-size: 26px;
    word-break: keep-all;
  }
`;

const SchoolTag = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  color: ${colors.textMuted};
  font-size: 13px;
`;

const Answer = styled.p`
  margin: 0 0 18px;
  color: ${colors.text};
  font-size: 18px;
  line-height: 1.6;
  word-break: keep-all;

  b {
    color: ${colors.accentSurfaceText};
  }
`;

const Counts = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;

  a {
    display: grid;
    gap: 2px;
    padding: 13px 16px;
    border: 1px solid ${colors.borderSoft};
    border-radius: 12px;
    background: ${colors.surface};
    color: ${colors.textMuted};
    font-size: 13px;
    text-decoration: none;
  }
  a:hover {
    border-color: ${colors.accent};
  }
  strong {
    color: ${colors.textStrong};
    font-size: 22px;
  }
  small {
    color: ${colors.accent};
  }
`;

const SectionBox = styled.section`
  margin-top: 30px;

  h3 {
    margin: 0 0 12px;
    color: ${colors.textStrong};
    font-size: 16px;
  }
`;

const Stories = styled.div`
  overflow: hidden;
  border: 1px solid ${colors.borderSoft};
  border-radius: 12px;

  > :last-child {
    border-bottom: 0;
  }
`;

const Pills = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 28px;
    padding: 4px 12px;
    border: 1px solid ${colors.border};
    border-radius: 999px;
    color: ${colors.text};
    font-size: 13px;
    font-weight: 600;
    text-decoration: none;
  }
  a:hover {
    border-color: ${colors.accent};
    color: ${colors.textStrong};
  }
  small {
    color: ${colors.textMuted};
    font-weight: 500;
  }
`;

const Note = styled.p`
  margin: 10px 0 0;
  color: ${colors.textMuted};
  font-size: 12px;
  line-height: 1.6;
`;
