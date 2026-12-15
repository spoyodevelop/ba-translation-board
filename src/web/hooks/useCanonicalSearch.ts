import { useEffect } from "react";

// 탭마다 내용이 달라 따로 색인하고, 작가·배지 필터나 가리킨 홍보는 같은 탭의 일부라 탭 주소 하나로 모은다.
export function useCanonicalSearch(search: string) {
  useEffect(() => {
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) return;
    canonical.href = `${window.location.origin}/${search}`;
  }, [search]);
}
