import { useMemo, useState } from "react";
import styled from "@emotion/styled";
import { schoolDisplayName } from "../../recap/schools.ts";
import type { CharacterSpotlight } from "../../recap/types.ts";
import { addressLink } from "../addressLink.ts";
import { searchForStudents } from "../boardAddress.ts";
import { colors } from "../theme.ts";
import { CharacterThumb } from "./CharacterThumb.tsx";
import { SchoolEmblem } from "./SchoolEmblem.tsx";
import {
  PillButton,
  Section,
  SectionEyebrow,
  SectionLead,
  SectionTitle,
  recapPalette,
} from "./recapStyles.ts";

type Props = {
  spotlights: Record<string, CharacterSpotlight>;
  // 아직 아무도 고르지 않았으면 null. 그때는 전체 1위를 보여 준다.
  selectedId: string | null;
  onSelectId: (characterId: string) => void;
  onOpenCharacterInBoard: (characterId: string) => void;
  onOpenArtist: (artistKey: string) => void;
};

function formatWeekRange(mondayIso: string): string {
  const [y, m, d] = mondayIso.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일 주간`;
}

export function CharacterSpotlightSection({
  spotlights,
  selectedId,
  onSelectId,
  onOpenCharacterInBoard,
  onOpenArtist,
}: Props) {
  const [query, setQuery] = useState("");
  const allCharacters = useMemo(
    () => Object.values(spotlights).sort((a, b) => a.rank - b.rank),
    [spotlights],
  );

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return allCharacters.slice(0, 12);
    return allCharacters
      .filter((c) => c.name.toLowerCase().includes(trimmed))
      .slice(0, 12);
  }, [allCharacters, query]);

  const picked = selectedId === null ? undefined : spotlights[selectedId];
  const current = picked ?? allCharacters[0] ?? null;

  return (
    <Section id="recap-spotlight">
      <SectionEyebrow>CHARACTER SPOTLIGHT</SectionEyebrow>
      <SectionTitle>내 최애 학생의 가을·겨울 찾아보기</SectionTitle>
      <SectionLead>
        순위표에 없던 학생도 여기서 바로 찾아볼 수 있어요. 학생 이름을 검색하거나
        골라 보세요.
      </SectionLead>

      <SearchRow>
        <SearchInput
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="학생 이름 검색 (예: 히후미, 유우카, 아루…)"
          aria-label="학생 이름 검색"
        />
      </SearchRow>

      <ChipList>
        {suggestions.map((char) => (
          <Chip
            key={char.id}
            type="button"
            $selected={current?.id === char.id}
            onClick={() => onSelectId(char.id)}
          >
            <CharacterThumb id={char.id} name={char.name} size={26} />
            {char.name}
          </Chip>
        ))}
        {suggestions.length === 0 && (
          <EmptyText>일치하는 학생을 찾지 못했어요.</EmptyText>
        )}
      </ChipList>

      {current && (
        <SpotlightCard>
          <SpotlightTop>
            <SpotlightIdentity>
              <CharacterThumb id={current.id} name={current.name} size={88} />
              <div>
                <SchoolTag>
                  {current.school && <SchoolEmblem id={current.school} size={16} />}
                  {schoolDisplayName(current.school)}
                </SchoolTag>
                <CharTitle>
                  {current.name} <RankPill>전체 {current.rank}위</RankPill>
                </CharTitle>
              </div>
            </SpotlightIdentity>
            <SpotlightLinks>
              <StudentLink {...addressLink(searchForStudents(current.id))}>프로필 보기</StudentLink>
              <BoardLinkButton
                type="button"
                onClick={() => onOpenCharacterInBoard(current.id)}
              >
                이야기 보러 가기 →
              </BoardLinkButton>
            </SpotlightLinks>
          </SpotlightTop>

          <MetricsRow>
            <Metric>
              <MetricVal>{current.totalCount.toLocaleString("ko-KR")}편</MetricVal>
              <MetricLabel>함께한 이야기</MetricLabel>
            </Metric>
            <Metric>
              <MetricVal>{current.translationCount.toLocaleString("ko-KR")}편</MetricVal>
              <MetricLabel>번역 탭</MetricLabel>
            </Metric>
            <Metric>
              <MetricVal>{current.creativeCount.toLocaleString("ko-KR")}편</MetricVal>
              <MetricLabel>창작 탭</MetricLabel>
            </Metric>
            {current.peakWeek && (
              <Metric>
                <MetricVal>{current.peakWeek.count}편</MetricVal>
                <MetricLabel>
                  가장 반짝였던 주 · {formatWeekRange(current.peakWeek.weekStart)}
                </MetricLabel>
              </Metric>
            )}
          </MetricsRow>

          <DetailGrid>
            <DetailBox>
              <DetailLabel>자주 함께 등장한 단짝 친구</DetailLabel>
              {current.friends.length > 0 ? (
                <DetailPills>
                  {current.friends.map((friend) => (
                    <PillButton
                      key={friend.id}
                      type="button"
                      onClick={() => onSelectId(friend.id)}
                    >
                      <CharacterThumb id={friend.id} name={friend.name} size={28} />
                      <span>{friend.name}</span>
                      <MutedCount>{friend.count}편</MutedCount>
                    </PillButton>
                  ))}
                </DetailPills>
              ) : (
                <EmptyText>단독으로 등장한 이야기가 많았어요.</EmptyText>
              )}
            </DetailBox>

            <DetailBox>
              <DetailLabel>이 학생을 자주 그려준 원작 작가</DetailLabel>
              {current.artists.length > 0 ? (
                <DetailPills>
                  {current.artists.map((artist) => (
                    <PillButton
                      key={artist.key}
                      type="button"
                      onClick={() => onOpenArtist(artist.key)}
                    >
                      <span>{artist.name}</span>
                      <MutedCount>{artist.works}편</MutedCount>
                    </PillButton>
                  ))}
                </DetailPills>
              ) : (
                <EmptyText>
                  최근 원작 작가 수집 기간에 연결된 작가가 아직 없어요.
                </EmptyText>
              )}
            </DetailBox>
          </DetailGrid>
        </SpotlightCard>
      )}
    </Section>
  );
}

const SearchRow = styled.div`
  margin-bottom: 12px;
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 11px 14px;
  background: ${colors.canvas};
  color: ${colors.textStrong};
  border: 1px solid ${colors.border};
  border-radius: 10px;
  font-size: 14px;

  &::placeholder {
    color: ${colors.textMuted};
  }

  &:focus {
    outline: none;
    border-color: ${colors.accent};
  }
`;

const ChipList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 18px;
`;

const Chip = styled.button<{ $selected: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px 4px 4px;
  background: ${({ $selected }) =>
    $selected ? colors.accentSurface : colors.surfaceRaised};
  color: ${({ $selected }) =>
    $selected ? colors.accentSurfaceText : colors.text};
  border: 1px solid
    ${({ $selected }) => ($selected ? colors.accent : colors.borderSoft)};
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    border-color: ${colors.accent};
  }
`;

const SpotlightCard = styled.div`
  padding: 20px;
  background: linear-gradient(
    145deg,
    ${colors.surfaceRaised} 0%,
    rgba(17, 18, 19, 0.7) 100%
  );
  border: 1px solid ${colors.border};
  border-radius: 14px;
`;

const SpotlightTop = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
`;

const SpotlightIdentity = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
`;

const SchoolTag = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  color: ${colors.accent};
  font-size: 12px;
  font-weight: 700;
`;

const CharTitle = styled.h3`
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 4px 0 0;
  color: ${colors.textStrong};
  font-size: 24px;
  font-weight: 800;
`;

const RankPill = styled.span`
  padding: 3px 9px;
  background: ${recapPalette.goldSurface};
  color: ${recapPalette.gold};
  border: 1px solid ${recapPalette.goldBorder};
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
`;

const SpotlightLinks = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const StudentLink = styled.a`
  padding: 9px 15px;
  border: 1px solid ${colors.border};
  border-radius: 9px;
  color: ${colors.text};
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;

  &:hover {
    border-color: ${colors.accent};
    color: ${colors.textStrong};
  }
`;

const BoardLinkButton = styled.button`
  padding: 9px 15px;
  background: ${colors.accentSurface};
  color: ${colors.accentSurfaceText};
  border: 1px solid ${colors.accent};
  border-radius: 9px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;

  &:hover {
    filter: brightness(1.1);
  }
`;

const MetricsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;

  @media (max-width: 640px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const Metric = styled.div`
  padding: 12px;
  background: rgba(17, 18, 19, 0.55);
  border: 1px solid ${colors.borderSoft};
  border-radius: 10px;
`;

const MetricVal = styled.div`
  color: ${colors.textStrong};
  font-size: 18px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
`;

const MetricLabel = styled.div`
  margin-top: 3px;
  color: ${colors.textMuted};
  font-size: 11px;
  line-height: 1.4;
  word-break: keep-all;
`;

const DetailGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const DetailBox = styled.div`
  padding: 14px;
  background: rgba(17, 18, 19, 0.4);
  border: 1px solid ${colors.borderSoft};
  border-radius: 10px;
`;

const DetailLabel = styled.div`
  margin-bottom: 10px;
  color: ${colors.textMuted};
  font-size: 12px;
  font-weight: 700;
`;

const DetailPills = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
`;

const MutedCount = styled.span`
  color: ${colors.textMuted};
  font-size: 12px;
  font-weight: 500;
`;

const EmptyText = styled.p`
  margin: 0;
  color: ${colors.textMuted};
  font-size: 13px;
`;
