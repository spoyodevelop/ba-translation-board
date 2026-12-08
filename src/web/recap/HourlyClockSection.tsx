import styled from "@emotion/styled";
import { colors } from "../theme.ts";
import {
  Section,
  SectionEyebrow,
  SectionLead,
  SectionTitle,
  recapPalette,
} from "./recapStyles.ts";

type Props = {
  translation: number[];
  creative: number[];
};

function peakHour(values: number[]): number {
  let best = 0;
  for (let i = 1; i < values.length; i++) {
    if (values[i] > values[best]) best = i;
  }
  return best;
}

export function HourlyClockSection({ translation, creative }: Props) {
  const maxVal = Math.max(...translation, ...creative, 1);
  const trPeak = peakHour(translation);
  const crPeak = peakHour(creative);

  return (
    <Section>
      <SectionEyebrow>24-HOUR RHYTHM</SectionEyebrow>
      <SectionTitle>키보토스의 하루</SectionTitle>
      <SectionLead>
        번역 이야기는 오후 {trPeak}시 무렵 가장 반갑게 찾아오고, 창작 이야기는
        저녁 {crPeak}시부터 밤과 새벽까지 불이 꺼지지 않고 이어졌어요. (한국
        시각 기준)
      </SectionLead>

      <Legend>
        <LegendItem>
          <Dot $color={colors.accent} /> 번역 이야기
        </LegendItem>
        <LegendItem>
          <Dot $color={recapPalette.creative} /> 창작 이야기
        </LegendItem>
      </Legend>

      <ChartWrap aria-label="시간대별 이야기 업로드 분포">
        {Array.from({ length: 24 }, (_, hour) => {
          const trH = Math.max(2, Math.round((translation[hour] / maxVal) * 100));
          const crH = Math.max(2, Math.round((creative[hour] / maxVal) * 100));
          return (
            <HourCol
              key={hour}
              title={`${hour}시 · 번역 ${translation[hour]}건 / 창작 ${creative[hour]}건`}
            >
              <Bars>
                <Bar $color={colors.accent} style={{ height: `${trH}%` }} />
                <Bar
                  $color={recapPalette.creative}
                  style={{ height: `${crH}%` }}
                />
              </Bars>
              <HourLabel>{hour % 3 === 0 ? `${hour}` : ""}</HourLabel>
            </HourCol>
          );
        })}
      </ChartWrap>
    </Section>
  );
}

const Legend = styled.div`
  display: flex;
  gap: 16px;
  margin-bottom: 14px;
  font-size: 12px;
  color: ${colors.textMuted};
`;

const LegendItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const Dot = styled.span<{ $color: string }>`
  width: 9px;
  height: 9px;
  border-radius: 3px;
  background: ${({ $color }) => $color};
`;

const ChartWrap = styled.div`
  display: grid;
  grid-template-columns: repeat(24, minmax(0, 1fr));
  gap: 4px;
  padding: 14px 10px 8px;
  background: ${colors.canvas};
  border: 1px solid ${colors.borderSoft};
  border-radius: 12px;
`;

const HourCol = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
`;

const Bars = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 2px;
  width: 100%;
  height: 110px;
`;

const Bar = styled.div<{ $color: string }>`
  flex: 1;
  background: ${({ $color }) => $color};
  border-radius: 3px 3px 0 0;
  opacity: 0.9;
`;

const HourLabel = styled.span`
  height: 14px;
  color: ${colors.textMuted};
  font-size: 10px;
  font-variant-numeric: tabular-nums;
`;
