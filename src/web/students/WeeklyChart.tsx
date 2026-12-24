import { useState } from "react";
import styled from "@emotion/styled";
import { boardConfigs } from "../../shared/boards.ts";
import type { Board } from "../../shared/boards.ts";
import { colors } from "../theme";
import type { WeekCount } from "./studentStories.ts";

// 색각 이상에서도 구분되고 어두운 바탕에서 대비가 3:1을 넘는 짝이다. 사이트 강조색 짝은 서로 너무 비슷하다.
const boardColors: Record<Board, string> = { translation: "#4c9f78", creative: "#7f8fe0" };
// 위에서부터 쌓는 순서다.
const stackOrder: Board[] = ["creative", "translation"];
const plotHeight = 120;

const total = (week: WeekCount) => week.translation + week.creative;

function weekLabel(weekStart: string): string {
  const [, month, day] = weekStart.split("-");
  return `${Number(month)}.${Number(day)}`;
}

function weekRange(weekStart: string): string {
  const end = new Date(`${weekStart}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  return `${weekLabel(weekStart)} ~ ${weekLabel(end.toISOString().slice(0, 10))}`;
}

export function WeeklyChart({ weeks }: { weeks: WeekCount[] }) {
  const [pointed, setPointed] = useState<WeekCount | null>(null);
  const peak = weeks.reduce((best, week) => (total(week) > total(best) ? week : best));
  const shown = pointed ?? peak;
  let shownLabel = weekRange(shown.weekStart);
  if (pointed === null) shownLabel = `최다 주간 · ${shownLabel}`;
  return (
    <>
      <Readout>
        <span>{shownLabel}</span>
        {(["translation", "creative"] as const).map((board) => (
          <span key={board}>
            <Swatch style={{ background: boardColors[board] }} aria-hidden="true" />
            {boardConfigs[board].label} <b>{shown[board]}</b>
          </span>
        ))}
      </Readout>
      {/* 같은 값을 아래 표로 읽을 수 있다. */}
      <Plot aria-hidden="true" onMouseLeave={() => setPointed(null)}>
        {weeks.map((week, index) => (
          <Column
            key={week.weekStart}
            $active={week === shown}
            onMouseEnter={() => setPointed(week)}
            onClick={() => setPointed(week)}
          >
            <Bars>
              {week === peak && <Peak>{total(week)}</Peak>}
              {stackOrder
                .filter((board) => week[board] > 0)
                .map((board) => (
                  <Bar
                    key={board}
                    style={{
                      height: Math.max(2, (week[board] / total(peak)) * plotHeight),
                      background: boardColors[board],
                    }}
                  />
                ))}
            </Bars>
            {/* 좁은 화면에서 날짜가 겹치지 않게 네 주마다 적는다. */}
            <Tick>{index % 4 === 0 && weekLabel(week.weekStart)}</Tick>
          </Column>
        ))}
      </Plot>
      <Table>
        <summary>표로 보기</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">주 시작일</th>
              <th scope="col">번역</th>
              <th scope="col">창작</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week.weekStart}>
                <th scope="row">{weekLabel(week.weekStart)}</th>
                <td>{week.translation}</td>
                <td>{week.creative}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Table>
    </>
  );
}

const Readout = styled.p`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin: 0 0 8px;
  color: ${colors.textMuted};
  font-size: 13px;

  b {
    color: ${colors.textStrong};
  }
`;

const Swatch = styled.i`
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 5px;
  border-radius: 3px;
`;

const Plot = styled.div`
  display: flex;
`;

const Column = styled.div<{ $active: boolean }>`
  flex: 1;
  min-width: 0;
  border-radius: 6px 6px 0 0;
  background: ${({ $active }) => ($active ? colors.surfaceRaised : "transparent")};
`;

const Bars = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
  /* 가장 높은 막대 위에 숫자가 들어갈 자리를 남긴다. */
  height: ${plotHeight + 26}px;
  border-bottom: 1px solid ${colors.border};
`;

const Bar = styled.div`
  flex: none;
  width: min(24px, 62%);

  /* 맨 위 막대만 둥글게 한다. 숫자가 앞에 있어도 막대끼리만 센다. */
  &:first-of-type {
    border-radius: 4px 4px 0 0;
  }
`;

const Peak = styled.span`
  color: ${colors.text};
  font-size: 12px;
  font-weight: 700;
`;

const Tick = styled.div`
  height: 18px;
  padding-top: 4px;
  color: ${colors.textMuted};
  font-size: 11px;
  text-align: center;
  white-space: nowrap;
`;

const Table = styled.details`
  margin-top: 8px;
  color: ${colors.textMuted};
  font-size: 12px;

  summary {
    cursor: pointer;
  }
  table {
    margin-top: 8px;
    border-collapse: collapse;
  }
  th,
  td {
    padding: 3px 18px 3px 0;
    font-weight: 500;
    text-align: left;
    font-variant-numeric: tabular-nums;
  }
`;
