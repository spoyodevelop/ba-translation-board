import styled from "@emotion/styled";
import { colors } from "../theme";

export const QuizFrame = styled.section`
  max-width: 480px;
  margin: 56px auto 72px;
  text-align: center;

  h2 {
    margin: 0;
    color: ${colors.textStrong};
    font-size: clamp(26px, 6.5vw, 36px);
    font-weight: 800;
    letter-spacing: -0.03em;
    word-break: keep-all;
  }
  p {
    margin: 12px 0 24px;
    color: ${colors.text};
    font-size: 15px;
    line-height: 1.6;
    word-break: keep-all;
  }

  @media (max-width: 560px) {
    margin-top: 40px;
  }
`;

export const QuizActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 22px;

  a,
  button {
    padding: 10px 18px;
    border: 1px solid ${colors.border};
    border-radius: 999px;
    background: transparent;
    color: ${colors.textStrong};
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
  }
  a:hover,
  button:hover {
    border-color: ${colors.accent};
  }
`;
