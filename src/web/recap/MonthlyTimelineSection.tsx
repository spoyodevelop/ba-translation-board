import styled from "@emotion/styled";
import type { MonthlyHighlight } from "../../recap/types.ts";
import { colors } from "../theme.ts";
import { CharacterThumb } from "./CharacterThumb.tsx";
import {
  Section,
  SectionEyebrow,
  SectionLead,
  SectionTitle,
  SubtleNote,
  recapPalette,
} from "./recapStyles.ts";

type Props = {
  monthly: MonthlyHighlight[];
  creativeStartDate: string;
  onSelectCharacter: (characterId: string) => void;
};

export function MonthlyTimelineSection({
  monthly,
  creativeStartDate,
  onSelectCharacter,
}: Props) {
  return (
    <Section>
      <SectionEyebrow>MONTHLY TIMELINE</SectionEyebrow>
      <SectionTitle>달력을 따라 걷는 월별 주인공</SectionTitle>
      <SectionLead>
        9월부터 12월까지, 그달 키보토스의 이야기를 이끌어 준 학생 Top 5를
        시간순으로 모아봤어요.
      </SectionLead>

      <MonthGrid>
        {monthly.map((item) => (
          <MonthCard key={item.month}>
            <MonthHeader>
              <MonthLabel>{item.label}</MonthLabel>
              <MonthTotal>{item.totalStories.toLocaleString("ko-KR")}편</MonthTotal>
            </MonthHeader>
            <MonthList>
              {item.topCharacters.map((char, idx) => (
                <MonthItem
                  key={char.id}
                  type="button"
                  $first={idx === 0}
                  onClick={() => onSelectCharacter(char.id)}
                >
                  <ItemLeft>
                    <Order $first={idx === 0}>{idx + 1}</Order>
                    <CharacterThumb id={char.id} name={char.name} size={30} />
                    <span>{char.name}</span>
                  </ItemLeft>
                  <ItemCount>{char.count}편</ItemCount>
                </MonthItem>
              ))}
            </MonthList>
          </MonthCard>
        ))}
      </MonthGrid>

      <SubtleNote>
        창작 탭은 {creativeStartDate.replaceAll("-", ".")}부터 수집을 시작해서
        10월 이후부터 전체 이야기 수가 더 풍성해졌어요.
      </SubtleNote>
    </Section>
  );
}

const MonthGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const MonthCard = styled.div`
  padding: 16px;
  background: ${colors.surfaceRaised};
  border: 1px solid ${colors.borderSoft};
  border-radius: 12px;
`;

const MonthHeader = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid ${colors.borderSoft};
`;

const MonthLabel = styled.h3`
  margin: 0;
  color: ${colors.textStrong};
  font-size: 16px;
  font-weight: 800;
`;

const MonthTotal = styled.span`
  color: ${colors.textMuted};
  font-size: 12px;
  font-variant-numeric: tabular-nums;
`;

const MonthList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const MonthItem = styled.button<{ $first: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px;
  background: ${({ $first }) => ($first ? recapPalette.goldSurface : "transparent")};
  border: 1px solid
    ${({ $first }) => ($first ? recapPalette.goldBorder : "transparent")};
  border-radius: 8px;
  color: ${({ $first }) => ($first ? colors.textStrong : colors.text)};
  font-size: 13px;
  font-weight: ${({ $first }) => ($first ? 700 : 500)};
  cursor: pointer;

  &:hover {
    background: ${colors.button};
  }
`;

const ItemLeft = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
`;

const Order = styled.span<{ $first: boolean }>`
  width: 18px;
  text-align: left;
  font-weight: 800;
  color: ${({ $first }) => ($first ? recapPalette.gold : colors.textMuted)};
`;

const ItemCount = styled.span`
  color: ${colors.textMuted};
  font-size: 12px;
  font-variant-numeric: tabular-nums;
`;
