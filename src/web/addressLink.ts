import type { MouseEvent } from "react";
import { navigateSearch } from "./hooks/useAddressSearch.ts";

// 새 탭으로 열기와 링크 복사가 되도록 링크로 두고, 같은 창에서 누르면 다시 불러오지 않고 화면만 바꾼다.
export function addressLink(search: string) {
  return {
    href: `/${search}`,
    onClick(event: MouseEvent<HTMLAnchorElement>) {
      const opensElsewhere =
        event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0;
      if (opensElsewhere) return;
      event.preventDefault();
      navigateSearch(() => search);
      window.scrollTo({ top: 0 });
    },
  };
}
