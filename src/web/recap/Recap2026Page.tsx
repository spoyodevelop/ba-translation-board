import { useEffect, useState } from "react";
import styled from "@emotion/styled";
import { colors } from "../theme.ts";
import { CharacterRankingSection } from "./CharacterRankingSection.tsx";
import { CharacterSpotlightSection } from "./CharacterSpotlightSection.tsx";
import { HourlyClockSection } from "./HourlyClockSection.tsx";
import { MonthlyTimelineSection } from "./MonthlyTimelineSection.tsx";
import { PersonalRecapCard } from "./PersonalRecapCard.tsx";
import { RecapHero } from "./RecapHero.tsx";
import { SchoolAndDuoSection } from "./SchoolAndDuoSection.tsx";
import { useRecapData } from "./useRecapData.ts";

type Props = {
  visitedPostIds: ReadonlySet<string>;
  followedArtistCount: number;
  onBackToBoard: () => void;
  onOpenCharacter: (characterId: string) => void;
  onOpenClub: (clubId: string) => void;
  onOpenArtist: (artistKey: string) => void;
};

export function Recap2026Page({
  visitedPostIds,
  followedArtistCount,
  onBackToBoard,
  onOpenCharacter,
  onOpenClub,
  onOpenArtist,
}: Props) {
  const { summary, personal, loading, personalLoading, error } = useRecapData(
    visitedPostIds,
    followedArtistCount,
  );
  const [spotlightId, setSpotlightId] = useState("kei");

  useEffect(() => {
    document.title = "2026 키보토스 연말 결산 | 블루아카이브 번역·창작 모아보기";
  }, []);

  useEffect(() => {
    if (summary && !summary.characterSpotlights[spotlightId]) {
      const firstId = summary.rankings.overall[0]?.id;
      if (firstId) setSpotlightId(firstId);
    }
  }, [summary, spotlightId]);

  function focusCharacter(characterId: string) {
    setSpotlightId(characterId);
    const el = document.getElementById("recap-spotlight");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (loading) {
    return (
      <Shell>
        <StatusBox>2026 연말 결산을 준비하는 중이에요…</StatusBox>
      </Shell>
    );
  }

  if (error || !summary) {
    return (
      <Shell>
        <StatusBox>
          <p>{error ?? "결산 데이터를 불러오지 못했어요."}</p>
          <FooterButton type="button" onClick={onBackToBoard}>
            ← 모아보기로 돌아가기
          </FooterButton>
        </StatusBox>
      </Shell>
    );
  }

  return (
    <Shell>
      <RecapHero summary={summary} onBackToBoard={onBackToBoard} />

      <PersonalRecapCard
        personal={personal}
        periodLabel={`${summary.period.startDate.replaceAll("-", ".")} – ${summary.period.endDate.replaceAll("-", ".")}`}
        loading={personalLoading}
        onSelectCharacter={focusCharacter}
        onOpenClub={onOpenClub}
        onOpenArtist={onOpenArtist}
      />

      <CharacterRankingSection
        rankings={summary.rankings}
        onSelectCharacter={focusCharacter}
      />

      <MonthlyTimelineSection
        monthly={summary.monthly}
        creativeStartDate={summary.period.creativeStartDate}
        onSelectCharacter={focusCharacter}
      />

      <SchoolAndDuoSection
        schools={summary.schools}
        duos={summary.duos}
        clubs={summary.clubs}
        onSelectCharacter={focusCharacter}
        onOpenClub={onOpenClub}
      />

      <CharacterSpotlightSection
        spotlights={summary.characterSpotlights}
        selectedId={spotlightId}
        onSelectId={setSpotlightId}
        onOpenCharacterInBoard={onOpenCharacter}
        onOpenArtist={onOpenArtist}
      />

      <HourlyClockSection
        translation={summary.hourly.translation}
        creative={summary.hourly.creative}
      />

      <Footer>
        <FooterNote>
          집계 기준일 ·{" "}
          {new Date(summary.generatedAt).toLocaleDateString("ko-KR", {
            dateStyle: "long",
            timeZone: "Asia/Seoul",
          })}
        </FooterNote>
        <FooterNote>
          Blue Archive © NEXON Games Co., Ltd.
        </FooterNote>
        <FooterButton type="button" onClick={onBackToBoard}>
          ← 모아보기 목록으로 돌아가기
        </FooterButton>
      </Footer>
    </Shell>
  );
}

const Shell = styled.main`
  width: min(100%, 860px);
  margin: 0 auto;
  padding: 56px 24px 80px;

  @media (max-width: 560px) {
    padding: 32px 14px 72px;
  }
`;

const StatusBox = styled.div`
  padding: 48px 20px;
  text-align: center;
  color: ${colors.textMuted};
  font-size: 15px;
`;

const Footer = styled.footer`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  margin-top: 44px;
  padding-top: 24px;
  border-top: 1px solid ${colors.borderSoft};
`;

const FooterNote = styled.p`
  margin: 0;
  color: ${colors.textMuted};
  font-size: 12px;
`;

const FooterButton = styled.button`
  padding: 11px 20px;
  background: ${colors.accentSurface};
  color: ${colors.accentSurfaceText};
  border: 1px solid ${colors.accent};
  border-radius: 10px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;

  &:hover {
    filter: brightness(1.08);
  }
`;
