import { useState } from "react";
import styled from "@emotion/styled";
import type { PersonalRecap } from "../../recap/personalRecap.ts";
import { colors } from "../theme.ts";
import {
  PillButton,
  SectionEyebrow,
  SectionLead,
  SectionTitle,
  SubtleNote,
  recapPalette,
} from "./recapStyles.ts";
import { CharacterThumb } from "./CharacterThumb.tsx";
import { SchoolEmblem } from "./SchoolEmblem.tsx";
import { exportPersonalRecapPng } from "./renderShareCardPng.ts";

type Props = {
  personal: PersonalRecap | null;
  periodLabel: string;
  loading: boolean;
  onSelectCharacter: (characterId: string) => void;
  onOpenClub: (clubId: string) => void;
  onOpenArtist: (artistKey: string) => void;
};

export function PersonalRecapCard({
  personal,
  periodLabel,
  loading,
  onSelectCharacter,
  onOpenClub,
  onOpenArtist,
}: Props) {
  const [saving, setSaving] = useState(false);

  if (loading) {
    return (
      <EmptyCard id="recap-personal">
        <SectionEyebrow>MY SCHALE LOG</SectionEyebrow>
        <SectionTitle>나만의 키보토스 독서 리포트를 정리하는 중이에요…</SectionTitle>
      </EmptyCard>
    );
  }

  if (!personal || personal.matchedStories === 0) {
    return (
      <EmptyCard id="recap-personal">
        <SectionEyebrow>MY SCHALE LOG</SectionEyebrow>
        <SectionTitle>나만의 키보토스 독서 리포트</SectionTitle>
        <SectionLead style={{ marginBottom: 0 }}>
          아직 이 브라우저에 쌓인 열람 기록이 없어요. 모아보기에서 번역이나 창작
          이야기를 열어보면, 선생님만의 칭호와 최애 학생·학원·단짝 기록이 여기에
          자동으로 채워져요. (모든 기록은 지금 쓰는 브라우저 안에서만 계산돼요.)
        </SectionLead>
      </EmptyCard>
    );
  }

  const trPct = Math.round((personal.translationRead / personal.matchedStories) * 100);
  const crPct = 100 - trPct;
  const top3 = personal.topCharacters.slice(0, 3);
  const maxCharCount = personal.topCharacters[0]?.count ?? 1;
  const maxMonthCount = Math.max(...personal.monthly.map((m) => m.count), 1);

  async function saveImage() {
    if (!personal || saving) return;
    setSaving(true);
    try {
      await exportPersonalRecapPng(personal, periodLabel);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Wrapper id="recap-personal">
      {/* 모바일 한 화면에 딱 맞게 캡처되도록 컴팩트한 세로 포스터로 구성한다. */}
      <PosterFrame>
        <PosterCard>
          <PosterMetaRow>
            <PosterBrand>SCHALE ARCHIVE · 2026</PosterBrand>
            <PosterPeriod>{periodLabel}</PosterPeriod>
          </PosterMetaRow>

          <PersonaBadge>✦ {personal.persona.badge}</PersonaBadge>
          <PersonaTitle>{personal.persona.title}</PersonaTitle>
          <PersonaSub>{personal.persona.subtitle}</PersonaSub>

          <CompactMetrics>
            <MetricTile>
              <MetricVal>{personal.matchedStories.toLocaleString("ko-KR")}편</MetricVal>
              <MetricLabel>함께한 이야기</MetricLabel>
            </MetricTile>
            <MetricTile>
              <MetricVal>{personal.uniqueCharactersMet}명</MetricVal>
              <MetricLabel>만난 학생</MetricLabel>
            </MetricTile>
            <MetricTile>
              <MetricVal>{personal.busiestMonth?.label ?? "-"}</MetricVal>
              <MetricLabel>
                {personal.busiestMonth
                  ? `최다 (${personal.busiestMonth.count}편)`
                  : "활발한 달"}
              </MetricLabel>
            </MetricTile>
          </CompactMetrics>

          <SplitBarWrap>
            <SplitLabels>
              <span>번역 {personal.translationRead}편 ({trPct}%)</span>
              <span>창작 {personal.creativeRead}편 ({crPct}%)</span>
            </SplitLabels>
            <SplitTrack>
              <SplitFill $color={recapPalette.sky} style={{ width: `${trPct}%` }} />
              <SplitFill $color={recapPalette.creative} style={{ width: `${crPct}%` }} />
            </SplitTrack>
          </SplitBarWrap>

          {top3.length > 0 && (
            <PosterTopSection>
              <PosterMiniLabel>내가 가장 자주 만나본 학생</PosterMiniLabel>
              <Top3Row>
                {top3.map((char, idx) => (
                  <Top3Chip
                    key={char.id}
                    type="button"
                    $first={idx === 0}
                    onClick={() => onSelectCharacter(char.id)}
                  >
                    <CharacterThumb id={char.id} name={char.name} size={52} />
                    <ChipRank $rank={idx + 1}>{idx + 1}위</ChipRank>
                    <ChipName>{char.name}</ChipName>
                    <ChipCount>{char.count}편</ChipCount>
                  </Top3Chip>
                ))}
              </Top3Row>
            </PosterTopSection>
          )}

          <PosterBottomGrid>
            <BottomHighlight>
              <HighlightLabel>가장 자주 찾은 학원</HighlightLabel>
              <HighlightValue>
                {personal.topSchool && <SchoolEmblem id={personal.topSchool.id} size={20} />}
                {personal.topSchool ? personal.topSchool.name : "집계 중"}
              </HighlightValue>
              {personal.topSchool && (
                <HighlightSub>
                  {personal.topSchool.count}편 · {personal.topSchool.sharePct}%
                </HighlightSub>
              )}
            </BottomHighlight>

            {personal.hiddenGem ? (
              <BottomHighlight $gold>
                <HighlightLabel $gold>
                  ✦ 나만의 취향 픽 (전체 {personal.hiddenGem.globalRank}위)
                </HighlightLabel>
                <HighlightValue>
                  <CharacterThumb
                    id={personal.hiddenGem.id}
                    name={personal.hiddenGem.name}
                    size={32}
                  />
                  {personal.hiddenGem.name}
                </HighlightValue>
                <HighlightSub>내 서재에서 {personal.hiddenGem.count}편 열람</HighlightSub>
              </BottomHighlight>
            ) : personal.topDuos[0] ? (
              <BottomHighlight $gold>
                <HighlightLabel $gold>✦ 자주 함께 본 단짝</HighlightLabel>
                <HighlightValue>
                  {personal.topDuos[0].firstName} &amp; {personal.topDuos[0].secondName}
                </HighlightValue>
                <HighlightSub>{personal.topDuos[0].count}편 함께 등장</HighlightSub>
              </BottomHighlight>
            ) : (
              <BottomHighlight>
                <HighlightLabel>팔로우 중인 원작 작가</HighlightLabel>
                <HighlightValue>{personal.followedArtistCount}명</HighlightValue>
                <HighlightSub>브라우저 로컬 저장</HighlightSub>
              </BottomHighlight>
            )}
          </PosterBottomGrid>

          <PosterWatermark>
            <span>블아 번역·창작 탭 모아보기</span>
            <span>ba-translation-board.vercel.app</span>
          </PosterWatermark>
        </PosterCard>

        {/* 버튼은 캡처 프레임 바깥에 두어 스크린샷이 깔끔하게 나오도록 한다. */}
        <ActionRow>
          <PrimaryAction type="button" onClick={() => void saveImage()} disabled={saving}>
            {saving ? "이미지 만드는 중…" : "카드로 저장 (PNG)"}
          </PrimaryAction>
        </ActionRow>
      </PosterFrame>

      <BentoGrid>
        {personal.topCharacters.length > 0 && (
          <BentoCard>
            <CardEyebrow>MY TOP 6</CardEyebrow>
            <CardTitle>내가 가장 자주 만나본 학생 상세</CardTitle>
            <CharList>
              {personal.topCharacters.map((char, idx) => {
                const pct = Math.max(10, Math.round((char.count / maxCharCount) * 100));
                return (
                  <CharRow
                    key={char.id}
                    type="button"
                    onClick={() => onSelectCharacter(char.id)}
                  >
                    <CharRank $first={idx === 0}>{idx + 1}</CharRank>
                    <NameCell>
                      <CharacterThumb id={char.id} name={char.name} size={32} />
                      <CharName>{char.name}</CharName>
                    </NameCell>
                    <MiniTrack>
                      <MiniFill $first={idx === 0} style={{ width: `${pct}%` }} />
                    </MiniTrack>
                    <CharCount>{char.count}편</CharCount>
                  </CharRow>
                );
              })}
            </CharList>
          </BentoCard>
        )}

        <BentoCard>
          <CardEyebrow>MY ACADEMY SHARE</CardEyebrow>
          <CardTitle>내 서재의 학원 비율</CardTitle>
          {personal.schools.length > 0 ? (
            <>
              <StackedTrack>
                {personal.schools.map((school, idx) => (
                  <StackedSegment
                    key={school.id}
                    $color={recapPalette.schoolPalette[idx % recapPalette.schoolPalette.length]}
                    style={{ flexGrow: school.count }}
                    title={`${school.name} ${school.count}편 (${school.sharePct}%)`}
                  />
                ))}
              </StackedTrack>
              <SchoolLegend>
                {personal.schools.map((school, idx) => (
                  <LegendRow key={school.id}>
                    <LegendLeft>
                      <ColorDot
                        $color={
                          recapPalette.schoolPalette[
                            idx % recapPalette.schoolPalette.length
                          ]
                        }
                      />
                      <SchoolEmblem id={school.id} size={18} />
                      <span>{school.name}</span>
                    </LegendLeft>
                    <LegendRight>
                      {school.count}편 · {school.sharePct}%
                    </LegendRight>
                  </LegendRow>
                ))}
              </SchoolLegend>
            </>
          ) : (
            <MutedMsg>열어본 이야기가 더 쌓이면 학원 비율이 나타나요.</MutedMsg>
          )}
        </BentoCard>

        <BentoCard>
          <CardEyebrow>MY DUOS &amp; CLUBS</CardEyebrow>
          <CardTitle>내 서재의 단짝과 동아리</CardTitle>

          {personal.topDuos.length > 0 ? (
            <SubSection style={{ marginTop: 0 }}>
              <SubLabel>자주 함께 본 단짝</SubLabel>
              <PillWrap>
                {personal.topDuos.map((duo) => (
                  <PillButton
                    key={`${duo.firstId}-${duo.secondId}`}
                    type="button"
                    onClick={() => onSelectCharacter(duo.firstId)}
                  >
                    <span>
                      {duo.firstName} &amp; {duo.secondName}
                    </span>
                    <SmallCount>{duo.count}편</SmallCount>
                  </PillButton>
                ))}
              </PillWrap>
            </SubSection>
          ) : (
            <MutedMsg>두 학생이 함께 등장한 이야기가 쌓이면 여기에 나타나요.</MutedMsg>
          )}

          {personal.topClubs.length > 0 && (
            <SubSection style={{ marginTop: 14 }}>
              <SubLabel>자주 만난 동아리</SubLabel>
              <PillWrap>
                {personal.topClubs.map((club) => (
                  <PillButton
                    key={club.id}
                    type="button"
                    onClick={() => onOpenClub(club.id)}
                  >
                    <span>{club.name}</span>
                    <SmallCount>{club.count}편</SmallCount>
                  </PillButton>
                ))}
              </PillWrap>
            </SubSection>
          )}
        </BentoCard>

        <BentoCard>
          <CardEyebrow>MONTHLY PACE &amp; ARTISTS</CardEyebrow>
          <CardTitle>월별 독서 리듬 &amp; 즐겨 읽은 작가</CardTitle>

          <MiniMonths>
            {personal.monthly.map((m) => {
              const hPct =
                m.count > 0 ? Math.max(14, Math.round((m.count / maxMonthCount) * 100)) : 4;
              const isPeak = personal.busiestMonth?.month === m.month && m.count > 0;
              return (
                <MonthCol key={m.month}>
                  <MonthVal>{m.count > 0 ? m.count : ""}</MonthVal>
                  <MonthBarTrack>
                    <MonthBarFill $peak={isPeak} style={{ height: `${hPct}%` }} />
                  </MonthBarTrack>
                  <MonthName>{m.label}</MonthName>
                </MonthCol>
              );
            })}
          </MiniMonths>

          {personal.topArtists.length > 0 && (
            <SubSection style={{ marginTop: 16 }}>
              <SubLabel>
                자주 읽은 원작 작가
                {personal.followedArtistCount > 0
                  ? ` · 팔로우 ${personal.followedArtistCount}명`
                  : ""}
              </SubLabel>
              <PillWrap>
                {personal.topArtists.map((artist) => (
                  <PillButton
                    key={artist.key}
                    type="button"
                    onClick={() => onOpenArtist(artist.key)}
                  >
                    <span>{artist.name}</span>
                    <SmallCount>{artist.count}편</SmallCount>
                  </PillButton>
                ))}
              </PillWrap>
            </SubSection>
          )}
        </BentoCard>
      </BentoGrid>

      <SubtleNote>
        이 리포트는 지금 쓰는 브라우저의 방문 기록(`localStorage`)만으로
        계산되며, 서버나 외부로 전송되지 않아요.
      </SubtleNote>
    </Wrapper>
  );
}

const Wrapper = styled.section`
  margin-top: 28px;
`;

const EmptyCard = styled.section`
  margin-top: 28px;
  padding: 24px;
  border-radius: 18px;
  background: ${recapPalette.glass};
  border: 1px solid ${recapPalette.borderGlow};
`;

const PosterFrame = styled.div`
  width: 100%;
`;

const PosterCard = styled.div`
  padding: 26px 26px 20px;
  border-radius: 22px;
  background: radial-gradient(
      110% 100% at 96% 0%,
      rgba(240, 207, 133, 0.17) 0%,
      rgba(98, 198, 245, 0.14) 38%,
      rgba(19, 23, 31, 0.98) 78%
    );
  border: 1px solid ${recapPalette.goldBorder};
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.42);

  @media (max-width: 560px) {
    padding: 18px 15px 14px;
    border-radius: 18px;
  }
`;

const PosterMetaRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
`;

const PosterBrand = styled.span`
  color: ${recapPalette.sky};
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.14em;
`;

const PosterPeriod = styled.span`
  color: ${colors.textMuted};
  font-size: 11px;
  font-variant-numeric: tabular-nums;
`;

const PersonaBadge = styled.span`
  display: inline-block;
  padding: 4px 10px;
  background: ${recapPalette.goldSurface};
  color: ${recapPalette.gold};
  border: 1px solid ${recapPalette.goldBorder};
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
`;

const PersonaTitle = styled.h2`
  margin: 10px 0 4px;
  color: ${colors.textStrong};
  font-size: clamp(21px, 5.2vw, 26px);
  font-weight: 800;
  line-height: 1.24;
  letter-spacing: -0.03em;
  word-break: keep-all;
`;

const PersonaSub = styled.p`
  margin: 0 0 14px;
  color: ${colors.text};
  font-size: 13px;
  line-height: 1.5;
  word-break: keep-all;
`;

const CompactMetrics = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 12px;
`;

const MetricTile = styled.div`
  padding: 10px 10px 9px;
  background: ${recapPalette.glassDeep};
  border: 1px solid ${recapPalette.borderGlow};
  border-radius: 12px;
`;

const MetricVal = styled.div`
  color: ${colors.textStrong};
  font-size: clamp(16px, 4.2vw, 19px);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
`;

const MetricLabel = styled.div`
  margin-top: 2px;
  color: ${colors.textMuted};
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const SplitBarWrap = styled.div`
  margin-bottom: 14px;
`;

const SplitLabels = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 5px;
  font-size: 11px;
  font-weight: 600;
  color: ${colors.text};
`;

const SplitTrack = styled.div`
  display: flex;
  height: 7px;
  border-radius: 999px;
  overflow: hidden;
  background: ${colors.canvas};
  gap: 2px;
`;

const SplitFill = styled.div<{ $color: string }>`
  height: 100%;
  background: ${({ $color }) => $color};
`;

const PosterTopSection = styled.div`
  margin-bottom: 12px;
`;

const PosterMiniLabel = styled.div`
  margin-bottom: 7px;
  color: ${colors.textMuted};
  font-size: 11px;
  font-weight: 700;
`;

const Top3Row = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
`;

const Top3Chip = styled.button<{ $first: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 9px 10px;
  background: ${({ $first }) =>
    $first ? recapPalette.goldSurface : recapPalette.glassDeep};
  border: 1px solid
    ${({ $first }) => ($first ? recapPalette.goldBorder : recapPalette.borderGlow)};
  border-radius: 12px;
  text-align: left;
  cursor: pointer;

  &:hover {
    border-color: ${recapPalette.sky};
  }
`;

const ChipRank = styled.span<{ $rank: number }>`
  margin-top: 6px;
  font-size: 10px;
  font-weight: 800;
  color: ${({ $rank }) =>
    $rank === 1
      ? recapPalette.gold
      : $rank === 2
        ? recapPalette.silver
        : recapPalette.bronze};
`;

const ChipName = styled.span`
  margin-top: 2px;
  color: ${colors.textStrong};
  font-size: 14px;
  font-weight: 800;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const ChipCount = styled.span`
  margin-top: 1px;
  color: ${colors.textMuted};
  font-size: 11px;
  font-variant-numeric: tabular-nums;
`;

const PosterBottomGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
`;

const BottomHighlight = styled.div<{ $gold?: boolean }>`
  padding: 10px 11px;
  background: ${({ $gold }) =>
    $gold ? "rgba(240, 207, 133, 0.08)" : recapPalette.glassDeep};
  border: 1px solid
    ${({ $gold }) => ($gold ? recapPalette.goldBorder : recapPalette.borderGlow)};
  border-radius: 12px;
`;

const HighlightLabel = styled.div<{ $gold?: boolean }>`
  color: ${({ $gold }) => ($gold ? recapPalette.gold : recapPalette.sky)};
  font-size: 10px;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const HighlightValue = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  color: ${colors.textStrong};
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const HighlightSub = styled.div`
  margin-top: 2px;
  color: ${colors.textMuted};
  font-size: 11px;
`;

const PosterWatermark = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid ${recapPalette.borderGlow};
  font-size: 10px;
  color: ${colors.textMuted};

  span:last-of-type {
    color: ${recapPalette.sky};
    font-weight: 700;
  }
`;

const ActionRow = styled.div`
  display: grid;
  margin-top: 10px;
`;

const PrimaryAction = styled.button`
  padding: 11px 14px;
  background: ${recapPalette.skySurface};
  color: ${recapPalette.sky};
  border: 1px solid ${recapPalette.skyBorder};
  border-radius: 12px;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: rgba(98, 198, 245, 0.2);
  }

  &:disabled {
    opacity: 0.6;
    cursor: default;
  }
`;

const BentoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 20px;

  @media (max-width: 680px) {
    grid-template-columns: 1fr;
  }
`;

const BentoCard = styled.div`
  padding: 20px;
  border-radius: 18px;
  background: linear-gradient(
    180deg,
    rgba(33, 36, 44, 0.86) 0%,
    rgba(23, 25, 31, 0.94) 100%
  );
  border: 1px solid ${recapPalette.borderGlow};
`;

const CardEyebrow = styled.div`
  color: ${recapPalette.sky};
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.14em;
`;

const CardTitle = styled.h3`
  margin: 6px 0 14px;
  color: ${colors.textStrong};
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.02em;
`;

const CharList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const NameCell = styled.span`
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
`;

const CharRow = styled.button`
  display: grid;
  grid-template-columns: 22px 122px 1fr 42px;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 9px;
  text-align: left;
  cursor: pointer;

  &:hover {
    background: rgba(255, 255, 255, 0.05);
    border-color: ${recapPalette.borderGlow};
  }
`;

const CharRank = styled.span<{ $first: boolean }>`
  color: ${({ $first }) => ($first ? recapPalette.gold : colors.textMuted)};
  font-size: 12px;
  font-weight: 800;
`;

const CharName = styled.span`
  color: ${colors.textStrong};
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const MiniTrack = styled.div`
  height: 7px;
  background: ${colors.canvas};
  border-radius: 999px;
  overflow: hidden;
`;

const MiniFill = styled.div<{ $first: boolean }>`
  height: 100%;
  border-radius: 999px;
  background: ${({ $first }) =>
    $first
      ? `linear-gradient(90deg, ${recapPalette.sky} 0%, ${recapPalette.gold} 100%)`
      : recapPalette.sky};
`;

const CharCount = styled.span`
  color: ${colors.textMuted};
  font-size: 12px;
  font-weight: 600;
  text-align: right;
  font-variant-numeric: tabular-nums;
`;

const StackedTrack = styled.div`
  display: flex;
  height: 14px;
  border-radius: 999px;
  overflow: hidden;
  gap: 2px;
  background: ${colors.canvas};
  margin-bottom: 16px;
`;

// 상위 학원만 보여 주므로 폭은 편수 비례(flex-grow)로 나눠 막대를 꽉 채운다.
const StackedSegment = styled.div<{ $color: string }>`
  flex: 0 1 0;
  min-width: 4px;
  height: 100%;
  background: ${({ $color }) => $color};
`;

const SchoolLegend = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;
`;

const LegendRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
`;

const LegendLeft = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: ${colors.textStrong};
  font-weight: 600;
`;

const ColorDot = styled.span<{ $color: string }>`
  width: 9px;
  height: 9px;
  border-radius: 3px;
  background: ${({ $color }) => $color};
`;

const LegendRight = styled.span`
  color: ${colors.textMuted};
  font-size: 12px;
  font-variant-numeric: tabular-nums;
`;

const SubSection = styled.div`
  margin-top: 10px;
`;

const SubLabel = styled.div`
  margin-bottom: 8px;
  color: ${colors.textMuted};
  font-size: 12px;
  font-weight: 700;
`;

const PillWrap = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
`;

const SmallCount = styled.span`
  color: ${colors.textMuted};
  font-size: 11px;
  font-weight: 500;
`;

const MiniMonths = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  padding: 12px 10px 8px;
  background: ${recapPalette.glassDeep};
  border: 1px solid ${recapPalette.borderGlow};
  border-radius: 12px;
`;

const MonthCol = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
`;

const MonthVal = styled.span`
  height: 15px;
  color: ${colors.text};
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
`;

const MonthBarTrack = styled.div`
  display: flex;
  align-items: flex-end;
  width: 24px;
  height: 62px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 6px;
  overflow: hidden;
`;

const MonthBarFill = styled.div<{ $peak: boolean }>`
  width: 100%;
  border-radius: 6px 6px 0 0;
  background: ${({ $peak }) =>
    $peak
      ? `linear-gradient(180deg, ${recapPalette.gold} 0%, ${recapPalette.sky} 100%)`
      : recapPalette.sky};
`;

const MonthName = styled.span`
  color: ${colors.textMuted};
  font-size: 11px;
  font-weight: 600;
`;

const MutedMsg = styled.p`
  margin: 0;
  color: ${colors.textMuted};
  font-size: 13px;
`;
