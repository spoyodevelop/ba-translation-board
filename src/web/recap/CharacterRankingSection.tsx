import { useState } from "react";
import styled from "@emotion/styled";
import { schoolDisplayName } from "../../recap/schools.ts";
import type { RankedItem, RecapSummary } from "../../recap/types.ts";
import { colors } from "../theme.ts";
import { CharacterThumb } from "./CharacterThumb.tsx";
import {
  Section,
  SectionEyebrow,
  SectionLead,
  SectionTitle,
  recapPalette,
} from "./recapStyles.ts";

type Scope = "overall" | "translation" | "creative";

type Props = {
  rankings: RecapSummary["rankings"];
  onSelectCharacter: (characterId: string) => void;
};

const scopeLabels: { id: Scope; label: string }[] = [
  { id: "overall", label: "전체 통합" },
  { id: "translation", label: "번역 탭" },
  { id: "creative", label: "창작 탭" },
];

export function CharacterRankingSection({ rankings, onSelectCharacter }: Props) {
  const [scope, setScope] = useState<Scope>("overall");
  const list: RankedItem[] = rankings[scope].slice(0, 12);
  const top3 = list.slice(0, 3);
  const rest = list.slice(3);
  const maxCount = list[0]?.count ?? 1;

  return (
    <Section>
      <HeaderRow>
        <div>
          <SectionEyebrow>CHARACTER AWARDS</SectionEyebrow>
          <SectionTitle>가장 많이 찾아온 학생 Top 12</SectionTitle>
        </div>
        <TabGroup role="tablist" aria-label="랭킹 범위">
          {scopeLabels.map((tab) => (
            <TabButton
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={scope === tab.id}
              $active={scope === tab.id}
              onClick={() => setScope(tab.id)}
            >
              {tab.label}
            </TabButton>
          ))}
        </TabGroup>
      </HeaderRow>

      <SectionLead>
        제목에 이름을 올리며 올가을·겨울을 가장 풍성하게 채워 준 학생이에요.
        학생을 누르면 아래 스포트라이트 카드에서 상세 기록을 볼 수 있어요.
      </SectionLead>

      <PodiumGrid>
        {top3.map((item, idx) => (
          <PodiumCard
            key={item.id}
            type="button"
            $rank={idx + 1}
            onClick={() => onSelectCharacter(item.id)}
          >
            <PodiumHead>
              <CharacterThumb id={item.id} name={item.name} size={68} />
              <div>
                <Medal $rank={idx + 1}>{idx + 1}위</Medal>
                <PodiumName>{item.name}</PodiumName>
                <PodiumSchool>{schoolDisplayName(item.school ?? null)}</PodiumSchool>
              </div>
            </PodiumHead>
            <PodiumCount>{item.count.toLocaleString("ko-KR")}편</PodiumCount>
          </PodiumCard>
        ))}
      </PodiumGrid>

      <BarList>
        {rest.map((item, idx) => {
          const rank = idx + 4;
          const widthPct = Math.max(8, Math.round((item.count / maxCount) * 100));
          return (
            <BarRow
              key={item.id}
              type="button"
              onClick={() => onSelectCharacter(item.id)}
            >
              <RankNum>{rank}</RankNum>
              <NameCell>
                <CharacterThumb id={item.id} name={item.name} size={36} />
                <CharName>{item.name}</CharName>
              </NameCell>
              <BarTrack>
                <BarFill style={{ width: `${widthPct}%` }} />
              </BarTrack>
              <CountVal>{item.count.toLocaleString("ko-KR")}편</CountVal>
            </BarRow>
          );
        })}
      </BarList>
    </Section>
  );
}

const HeaderRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
`;

const TabGroup = styled.div`
  display: inline-flex;
  padding: 3px;
  background: ${colors.canvas};
  border: 1px solid ${colors.borderSoft};
  border-radius: 10px;
`;

const TabButton = styled.button<{ $active: boolean }>`
  padding: 6px 12px;
  background: ${({ $active }) => ($active ? colors.accentSurface : "transparent")};
  color: ${({ $active }) => ($active ? colors.accentSurfaceText : colors.textMuted)};
  border: none;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;

  &:hover {
    color: ${colors.textStrong};
  }
`;

const PodiumGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
`;

const PodiumCard = styled.button<{ $rank: number }>`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 16px 16px 14px;
  text-align: left;
  background: ${({ $rank }) =>
    $rank === 1 ? recapPalette.goldSurface : colors.surfaceRaised};
  border: 1px solid
    ${({ $rank }) => ($rank === 1 ? recapPalette.goldBorder : colors.borderSoft)};
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease;

  &:hover {
    transform: translateY(-2px);
    border-color: ${({ $rank }) =>
      $rank === 1 ? recapPalette.gold : colors.accent};
  }
`;

const PodiumHead = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Medal = styled.span<{ $rank: number }>`
  font-size: 12px;
  font-weight: 800;
  color: ${({ $rank }) =>
    $rank === 1
      ? recapPalette.gold
      : $rank === 2
        ? recapPalette.silver
        : recapPalette.bronze};
`;

const PodiumName = styled.div`
  margin-top: 6px;
  color: ${colors.textStrong};
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.02em;
`;

const PodiumSchool = styled.div`
  margin-top: 2px;
  color: ${colors.textMuted};
  font-size: 12px;
`;

const PodiumCount = styled.div`
  margin-top: 12px;
  color: ${colors.text};
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
`;

const BarList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const BarRow = styled.button`
  display: grid;
  grid-template-columns: 28px 132px 1fr 56px;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 10px;
  text-align: left;
  cursor: pointer;

  &:hover {
    background: ${colors.surfaceRaised};
    border-color: ${colors.borderSoft};
  }

  @media (max-width: 480px) {
    grid-template-columns: 24px 112px 1fr 48px;
    gap: 8px;
    padding: 7px 6px;
  }
`;

const RankNum = styled.span`
  color: ${colors.textMuted};
  font-size: 13px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
`;

const NameCell = styled.span`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
`;

const CharName = styled.span`
  color: ${colors.textStrong};
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const BarTrack = styled.div`
  height: 8px;
  background: ${colors.canvas};
  border-radius: 999px;
  overflow: hidden;
`;

const BarFill = styled.div`
  height: 100%;
  background: linear-gradient(90deg, ${colors.accentSurface} 0%, ${colors.accent} 100%);
  border-radius: 999px;
`;

const CountVal = styled.span`
  color: ${colors.text};
  font-size: 13px;
  font-weight: 600;
  text-align: right;
  font-variant-numeric: tabular-nums;
`;
