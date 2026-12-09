import styled from "@emotion/styled";
import type { DateRange } from "../dateJump.ts";
import { colors } from "../theme";

type Props = {
  range: DateRange;
  onJump: (date: string) => void;
};

// 고른 날짜는 이동 뒤 페이지를 넘기면 맞지 않게 되므로 상태로 붙잡지 않는다.
export function DateJump({ range, onJump }: Props) {
  return (
    <DateInput
      type="date"
      aria-label="날짜로 이동"
      title="날짜로 이동"
      min={range.oldest}
      max={range.newest}
      onChange={(event) => onJump(event.target.value)}
    />
  );
}

const DateInput = styled.input`
  height: 32px;
  padding: 0 8px;
  border: 1px solid ${colors.border};
  border-radius: 7px;
  background: ${colors.canvas};
  color: ${colors.text};
  font: inherit;

  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
  }
`;
