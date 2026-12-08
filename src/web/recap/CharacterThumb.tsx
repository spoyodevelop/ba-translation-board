import { useState } from "react";
import styled from "@emotion/styled";
import { colors } from "../theme.ts";
import { characterThumbnailUrl } from "./recapImages.ts";
import { recapPalette } from "./recapStyles.ts";

type Props = {
  id: string;
  name: string;
  size: number;
};

// 없는 캐릭터가 생겨도 화면이 깨지지 않게 이름 첫 글자로 대신한다.
export function CharacterThumb({ id, name, size }: Props) {
  const [failed, setFailed] = useState(false);
  return (
    <Frame style={{ width: size, height: size }} aria-hidden="true">
      {failed ? (
        <Initial style={{ fontSize: Math.round(size * 0.42) }}>{name.slice(0, 1)}</Initial>
      ) : (
        <img
          src={characterThumbnailUrl(id)}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}
    </Frame>
  );
}

// 투명 배경 이미지라 어두운 카드 위에서도 윤곽이 보이도록 옅은 원판을 깐다.
const Frame = styled.span`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: radial-gradient(circle at 50% 35%, ${recapPalette.skySurface} 0%, rgba(255, 255, 255, 0.04) 70%);
  border: 1px solid ${recapPalette.borderGlow};
  border-radius: 50%;

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const Initial = styled.span`
  color: ${colors.textMuted};
  font-weight: 800;
  line-height: 1;
`;
