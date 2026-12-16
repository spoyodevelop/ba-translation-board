import styled from "@emotion/styled";
import { colors } from "../theme";

// 다른 사이트처럼 짧게 알린다. 수집 항목을 나열하면 오히려 감시처럼 읽힌다.
export function AnalyticsNotice() {
  return (
    <Notice>
      사이트 개선을 위해 Google Analytics를 사용하며, 데이터는 익명으로
      보관해요.
    </Notice>
  );
}

const Notice = styled.p`
  margin: 24px 0 0;
  color: ${colors.textMuted};
  font-size: 12px;
  line-height: 1.6;
`;
