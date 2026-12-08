import styled from "@emotion/styled";
import type { RecapSummary } from "../../recap/types.ts";
import { colors } from "../theme.ts";
import { recapPalette } from "./recapStyles.ts";

type Props = {
  summary: RecapSummary;
  onBackToBoard: () => void;
};

function formatDateDot(isoDate: string): string {
  return isoDate.replaceAll("-", ".");
}

export function RecapHero({ summary, onBackToBoard }: Props) {
  const { period, totals } = summary;
  return (
    <HeroCard>
      <HaloDecor aria-hidden="true" viewBox="0 0 320 320" fill="none">
        <circle cx="160" cy="160" r="118" stroke="url(#haloGrad)" strokeWidth="1.5" strokeDasharray="6 6" />
        <circle cx="160" cy="160" r="88" stroke="url(#haloGrad)" strokeWidth="2.5" opacity="0.65" />
        <circle cx="160" cy="160" r="56" stroke="url(#haloGrad)" strokeWidth="1" opacity="0.4" />
        <defs>
          <linearGradient id="haloGrad" x1="40" y1="40" x2="280" y2="280" gradientUnits="userSpaceOnUse">
            <stop stopColor="#62c6f5" />
            <stop offset="0.55" stopColor="#f0cf85" />
            <stop offset="1" stopColor="#80a995" />
          </linearGradient>
        </defs>
      </HaloDecor>

      <Content>
        <TopRow>
          <BackButton type="button" onClick={onBackToBoard}>
            ← 모아보기로 돌아가기
          </BackButton>
          <PeriodBadge>
            ✦ {formatDateDot(period.startDate)} – {formatDateDot(period.endDate)}
          </PeriodBadge>
        </TopRow>

        <Eyebrow>SCHALE ARCHIVE · 2026 YEAR-END RECAP</Eyebrow>
        <HeroTitle>
          키보토스의 가을과 겨울을
          <br />
          <GradientText>함께 채운 이야기들</GradientText>
        </HeroTitle>
        <HeroDesc>
          지난 석 달 동안 블아 번역·창작 모아보기에 차곡차곡 모인 기록을 돌아봐요.
          같은 작품이 양쪽에 올라온 묶음은 하나의 이야기로 세었어요.
        </HeroDesc>

        <StatGrid>
          <StatBox $highlight>
            <StatValue>{totals.stories.toLocaleString("ko-KR")}편</StatValue>
            <StatLabel>모인 전체 이야기</StatLabel>
          </StatBox>
          <StatBox>
            <StatValue>{totals.translationStories.toLocaleString("ko-KR")}편</StatValue>
            <StatLabel>번역 이야기</StatLabel>
          </StatBox>
          <StatBox>
            <StatValue>{totals.creativeStories.toLocaleString("ko-KR")}편</StatValue>
            <StatLabel>창작 이야기</StatLabel>
          </StatBox>
          <StatBox>
            <StatValue>{totals.matchedCharacters}명</StatValue>
            <StatLabel>이야기에 등장한 학생</StatLabel>
          </StatBox>
        </StatGrid>
      </Content>
    </HeroCard>
  );
}

const HeroCard = styled.header`
  position: relative;
  padding: 32px 28px 28px;
  border-radius: 22px;
  background: radial-gradient(
      95% 115% at 96% 4%,
      rgba(98, 198, 245, 0.2) 0%,
      rgba(240, 207, 133, 0.12) 38%,
      rgba(22, 25, 32, 0.96) 78%
    );
  border: 1px solid ${recapPalette.skyBorder};
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.36);
  overflow: hidden;

  @media (max-width: 560px) {
    padding: 22px 16px 20px;
    border-radius: 18px;
  }
`;

const HaloDecor = styled.svg`
  position: absolute;
  top: -78px;
  right: -68px;
  width: 300px;
  height: 300px;
  opacity: 0.45;
  pointer-events: none;

  @media (max-width: 560px) {
    width: 210px;
    height: 210px;
    top: -64px;
    right: -64px;
    opacity: 0.32;
  }
`;

const Content = styled.div`
  position: relative;
  z-index: 1;
`;

const TopRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 24px;
`;

const BackButton = styled.button`
  padding: 7px 14px;
  background: rgba(255, 255, 255, 0.06);
  color: ${colors.textStrong};
  border: 1px solid ${recapPalette.borderGlow};
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  backdrop-filter: blur(8px);

  &:hover {
    background: rgba(255, 255, 255, 0.12);
  }
`;

const PeriodBadge = styled.span`
  padding: 5px 12px;
  background: ${recapPalette.goldSurface};
  color: ${recapPalette.gold};
  border: 1px solid ${recapPalette.goldBorder};
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
`;

const Eyebrow = styled.div`
  color: ${recapPalette.sky};
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.18em;
`;

const HeroTitle = styled.h1`
  margin: 12px 0 14px;
  color: ${colors.textStrong};
  font-size: clamp(28px, 5vw, 42px);
  line-height: 1.2;
  letter-spacing: -0.04em;
  word-break: keep-all;
`;

const GradientText = styled.span`
  background: linear-gradient(92deg, #ffffff 0%, #9ee0ff 52%, #f0cf85 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
`;

const HeroDesc = styled.p`
  margin: 0 0 24px;
  max-width: 600px;
  color: ${colors.text};
  font-size: 15px;
  line-height: 1.65;
  word-break: keep-all;
`;

const StatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;

  @media (max-width: 640px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const StatBox = styled.div<{ $highlight?: boolean }>`
  padding: 15px 14px;
  background: ${({ $highlight }) =>
    $highlight ? "rgba(98, 198, 245, 0.12)" : recapPalette.glassDeep};
  border: 1px solid
    ${({ $highlight }) =>
      $highlight ? recapPalette.skyBorder : recapPalette.borderGlow};
  border-radius: 14px;
`;

const StatValue = styled.div`
  color: ${colors.textStrong};
  font-size: clamp(20px, 3vw, 25px);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.03em;
`;

const StatLabel = styled.div`
  margin-top: 4px;
  color: ${colors.textMuted};
  font-size: 12px;
`;
