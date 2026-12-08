import styled from "@emotion/styled";
import { colors } from "../theme.ts";

export const recapPalette = {
  sky: "#62c6f5",
  skySurface: "rgba(98, 198, 245, 0.12)",
  skyBorder: "rgba(98, 198, 245, 0.34)",
  gold: "#f0cf85",
  goldSurface: "rgba(240, 207, 133, 0.13)",
  goldBorder: "rgba(240, 207, 133, 0.38)",
  silver: "#cbd4e1",
  bronze: "#d4a27d",
  creative: "#a7b2e6",
  creativeSurface: "rgba(167, 178, 230, 0.14)",
  glass: "rgba(26, 29, 36, 0.78)",
  glassDeep: "rgba(14, 17, 23, 0.72)",
  borderGlow: "rgba(255, 255, 255, 0.09)",
  schoolPalette: ["#62c6f5", "#f0cf85", "#80a995", "#a7b2e6", "#e5989b"],
} as const;

// 순위 메달 색. 화면 컴포넌트와 공유 카드 PNG가 같은 색을 쓰도록 여기서만 정한다.
export function rankColor(rank: number): string {
  if (rank === 1) return recapPalette.gold;
  if (rank === 2) return recapPalette.silver;
  return recapPalette.bronze;
}

export const Section = styled.section`
  position: relative;
  margin-top: 36px;
  padding: 28px 26px;
  background: linear-gradient(
    180deg,
    rgba(34, 37, 45, 0.85) 0%,
    rgba(24, 26, 32, 0.92) 100%
  );
  border: 1px solid ${recapPalette.borderGlow};
  border-radius: 20px;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.28);
  overflow: hidden;

  @media (max-width: 560px) {
    margin-top: 24px;
    padding: 22px 16px;
    border-radius: 16px;
  }
`;

export const SectionEyebrow = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: ${recapPalette.sky};
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
`;

export const SectionTitle = styled.h2`
  margin: 8px 0 6px;
  color: ${colors.textStrong};
  font-size: clamp(21px, 3.2vw, 26px);
  font-weight: 800;
  letter-spacing: -0.03em;
  word-break: keep-all;
`;

export const SectionLead = styled.p`
  margin: 0 0 22px;
  color: ${colors.textMuted};
  font-size: 14px;
  line-height: 1.65;
  word-break: keep-all;
`;

export const PillButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.04);
  color: ${colors.text};
  border: 1px solid ${recapPalette.borderGlow};
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, transform 0.14s ease, color 0.16s ease;

  &:hover {
    background: ${recapPalette.skySurface};
    border-color: ${recapPalette.skyBorder};
    color: ${colors.textStrong};
    transform: translateY(-1px);
  }

  &:focus-visible {
    outline: 2px solid ${recapPalette.sky};
    outline-offset: 2px;
  }
`;

export const SubtleNote = styled.p`
  margin: 16px 0 0;
  color: ${colors.textMuted};
  font-size: 12px;
  line-height: 1.55;
  word-break: keep-all;
`;
