import { useMemo } from "react";
import { artistFilterFromSearch, searchForArtistFilter } from "../boardAddress.ts";
import type { ArtistFilter } from "../boardAddress.ts";
import { navigateSearch, useAddressSearch } from "./useAddressSearch.ts";

export function useArtistFilter() {
  const search = useAddressSearch();
  // 목록 필터링의 useMemo가 매 렌더 다시 돌지 않도록 주소가 같으면 같은 객체를 준다.
  const filter = useMemo(() => artistFilterFromSearch(search), [search]);
  function selectFilter(next: ArtistFilter | null) {
    navigateSearch((current) => searchForArtistFilter(current, next));
  }
  return { filter, selectFilter };
}
