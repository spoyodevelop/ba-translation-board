import { useMemo } from "react";
import { badgeFromSearch, searchForBadge } from "../boardAddress.ts";
import type { Badge, BadgeCatalog } from "../badges.ts";
import { navigateSearch, useAddressSearch } from "./useAddressSearch.ts";

export function useBadgeFilter(catalog: BadgeCatalog) {
  const search = useAddressSearch();
  // catalog.lookup은 부를 때마다 새 객체를 만든다. 목록 필터링의 useMemo가 매 렌더 다시 돌지 않게 한다.
  const badge = useMemo(() => badgeFromSearch(search, catalog), [search, catalog]);
  function selectBadge(next: Badge | null) {
    navigateSearch((current) => searchForBadge(current, next));
  }
  return { badge, selectBadge };
}
