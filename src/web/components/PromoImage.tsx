import { useState } from "react";

// 이미지를 못 받으면 깨진 그림 대신 fallback을 보여 준다. 홍보 링크는 이미지와 상관없이 동작해야 한다.
export function PromoImage({ src, fallback }: { src: string | null; fallback: string }) {
  const [failed, setFailed] = useState(false);
  if (src === null || failed) return <span>{fallback}</span>;
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />;
}
