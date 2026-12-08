import { useState } from "react";
import styled from "@emotion/styled";
import { schoolEmblemUrl } from "./recapImages.ts";

type Props = {
  id: string;
  size: number;
};

// 엠블럼이 없는 학원(총학생회·샬레·크로노스)은 빈자리도 남기지 않아 이름이 밀려 보이지 않게 한다.
export function SchoolEmblem({ id, size }: Props) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <Frame style={{ width: size, height: size }} aria-hidden="true">
      <img
        src={schoolEmblemUrl(id)}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    </Frame>
  );
}

const Frame = styled.span`
  display: inline-flex;
  flex: none;
  opacity: 0.85;

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
`;
