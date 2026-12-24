import styled from "@emotion/styled";
import { addressLink } from "../addressLink.ts";
import { searchForQuiz } from "../boardAddress.ts";

const awning = "#e9685a";
const cream = "#fff3dc";
const ink = "#33241c";

// 게시판이 하나 더 있는 것으로 보이지 않게, 탭과 다른 색과 모양으로 잠깐 열린 가판대처럼 세운다.
export function QuizStand({ isOpen }: { isOpen: boolean }) {
  return (
    <Stand {...addressLink(searchForQuiz())} aria-current={isOpen ? "page" : undefined}>
      <Awning aria-hidden="true" />
      퀴즈!
    </Stand>
  );
}

const Stand = styled.a`
  position: relative;
  flex: none;
  /* 탭 줄보다 살짝 위로 솟는다. */
  margin-top: -8px;
  padding: 19px 14px 7px;
  border-radius: 5px 5px 7px 7px;
  background: ${cream};
  box-shadow: 0 5px 14px rgba(0, 0, 0, 0.45);
  color: ${ink};
  font-size: 15px;
  font-weight: 800;
  line-height: 1.3;
  text-decoration: none;
  white-space: nowrap;
  transform: rotate(-4deg);
  transform-origin: bottom center;
  transition: transform 0.15s ease;

  &:hover {
    transform: rotate(0deg) translateY(-3px);
  }
  &[aria-current] {
    transform: none;
  }
  &:focus-visible {
    outline: 2px solid ${cream};
    outline-offset: 5px;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/* 줄무늬 폭과 물결 폭이 같아야 천막 자락이 줄무늬마다 하나씩 떨어진다. */
const Awning = styled.span`
  position: absolute;
  top: -3px;
  right: -5px;
  left: -5px;
  height: 16px;
  border-radius: 5px 5px 0 0;
  background: repeating-linear-gradient(
    90deg,
    ${awning} 0 calc(100% / 7),
    #ffffff calc(100% / 7) calc(200% / 7)
  );
  mask:
    linear-gradient(#000 0 0) top / 100% 12px no-repeat,
    radial-gradient(circle at 50% 0, #000 70%, transparent 72%) bottom left / calc(100% / 7) 6px
      repeat-x;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.35));
`;
