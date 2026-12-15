import styled from "@emotion/styled";

export const Shell = styled.main`
  width: min(100%, 860px);
  margin: 0 auto;
  padding: 72px 24px;
  @media (max-width: 560px) {
    /* 아래쪽은 화면 구석에 떠 있는 '불편한 점이 있나요?' 버튼이 마지막 줄을 가리지 않을 만큼 둔다. */
    padding: 42px 14px 88px;
  }
`;
