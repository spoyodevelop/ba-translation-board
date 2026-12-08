import styled from "@emotion/styled";
import type { DuoItem, RankedItem } from "../../recap/types.ts";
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
  schools: { id: string; name: string; count: number }[];
  duos: DuoItem[];
  clubs: RankedItem[];
  onSelectCharacter: (characterId: string) => void;
  onOpenClub: (clubId: string) => void;
};

export function SchoolAndDuoSection({
  schools,
  duos,
  clubs,
  onSelectCharacter,
  onOpenClub,
}: Props) {
  const topSchools = schools.slice(0, 10);
  const maxSchool = topSchools[0]?.count ?? 1;

  return (
    <>
      <Section>
        <SectionEyebrow>SCHOOL STORIES</SectionEyebrow>
        <SectionTitle>학원별로 모인 이야기</SectionTitle>
        <SectionLead>
          이야기 속에 등장한 학생들의 소속 학원 기준으로 집계했어요. 트리니티와
          밀레니엄이 근소한 차이로 나란히 많은 이야기를 선물해 주었어요.
        </SectionLead>

        <SchoolList>
          {topSchools.map((school, idx) => {
            const pct = Math.max(6, Math.round((school.count / maxSchool) * 100));
            return (
              <SchoolRow key={school.id}>
                <SchoolRank>{idx + 1}</SchoolRank>
                <SchoolNameCell>
                  <SchoolEmblem id={school.id} size={20} />
                  <SchoolName>{school.name}</SchoolName>
                </SchoolNameCell>
                <Track>
                  <Fill style={{ width: `${pct}%` }} $top={idx < 2} />
                </Track>
                <SchoolCount>{school.count.toLocaleString("ko-KR")}편</SchoolCount>
              </SchoolRow>
            );
          })}
        </SchoolList>
      </Section>

      <Section>
        <SectionEyebrow>BEST DUOS & CLUBS</SectionEyebrow>
        <SectionTitle>함께여서 더 반가웠던 단짝과 동아리</SectionTitle>
        <SectionLead>
          한 제목에 나란히 이름을 올리며 케미를 보여 준 단짝 조합과, 제목에서
          자주 불린 동아리예요.
        </SectionLead>

        <SubTitle>자주 함께 등장한 단짝 Top 8</SubTitle>
        <DuoGrid>
          {duos.slice(0, 8).map((duo, idx) => (
            <DuoCard key={`${duo.firstId}-${duo.secondId}`}>
              <DuoRank>{idx + 1}</DuoRank>
              <DuoNames>
                <NameBtn
                  type="button"
                  onClick={() => onSelectCharacter(duo.firstId)}
                >
                  <CharacterThumb id={duo.firstId} name={duo.firstName} size={34} />
                  {duo.firstName}
                </NameBtn>
                <Amp>&amp;</Amp>
                <NameBtn
                  type="button"
                  onClick={() => onSelectCharacter(duo.secondId)}
                >
                  <CharacterThumb id={duo.secondId} name={duo.secondName} size={34} />
                  {duo.secondName}
                </NameBtn>
              </DuoNames>
              <DuoCount>{duo.count}편</DuoCount>
            </DuoCard>
          ))}
        </DuoGrid>

        <SubTitle style={{ marginTop: 24 }}>제목에서 자주 만난 동아리</SubTitle>
        <ClubRow>
          {clubs.slice(0, 10).map((club) => (
            <PillButton
              key={club.id}
              type="button"
              onClick={() => onOpenClub(club.id)}
            >
              <span>{club.name}</span>
              <ClubCount>{club.count}편</ClubCount>
            </PillButton>
          ))}
        </ClubRow>
      </Section>
    </>
  );
}

const SchoolList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const SchoolRow = styled.div`
  display: grid;
  grid-template-columns: 24px 178px 1fr 60px;
  align-items: center;
  gap: 10px;

  @media (max-width: 560px) {
    grid-template-columns: 20px 144px 1fr 50px;
    gap: 8px;
  }
`;

const SchoolRank = styled.span`
  color: ${colors.textMuted};
  font-size: 12px;
  font-weight: 700;
`;

const SchoolNameCell = styled.span`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
`;

const SchoolName = styled.span`
  color: ${colors.textStrong};
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Track = styled.div`
  height: 9px;
  background: ${colors.canvas};
  border-radius: 999px;
  overflow: hidden;
`;

const Fill = styled.div<{ $top: boolean }>`
  height: 100%;
  border-radius: 999px;
  background: ${({ $top }) =>
    $top
      ? `linear-gradient(90deg, ${colors.accent} 0%, ${recapPalette.gold} 100%)`
      : colors.accent};
`;

const SchoolCount = styled.span`
  color: ${colors.text};
  font-size: 13px;
  font-weight: 600;
  text-align: right;
  font-variant-numeric: tabular-nums;
`;

const SubTitle = styled.h3`
  margin: 0 0 12px;
  color: ${colors.textStrong};
  font-size: 15px;
  font-weight: 700;
`;

const DuoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
`;

const DuoCard = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  background: ${colors.surfaceRaised};
  border: 1px solid ${colors.borderSoft};
  border-radius: 10px;
`;

const DuoRank = styled.span`
  color: ${recapPalette.gold};
  font-size: 12px;
  font-weight: 800;
  width: 16px;
`;

const DuoNames = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
`;

const NameBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 4px;
  background: none;
  border: none;
  color: ${colors.textStrong};
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  border-radius: 4px;

  &:hover {
    color: ${colors.accent};
    background: ${colors.button};
  }
`;

const Amp = styled.span`
  color: ${colors.textMuted};
  font-size: 12px;
`;

const DuoCount = styled.span`
  color: ${colors.textMuted};
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
`;

const ClubRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const ClubCount = styled.span`
  color: ${colors.textMuted};
  font-size: 12px;
  font-weight: 500;
`;
