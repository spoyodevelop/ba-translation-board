import { boardFromSearch, searchForTab } from "../boardAddress.ts";
import type { TabId } from "../boardAddress.ts";
import { navigateSearch, useAddressSearch } from "./useAddressSearch.ts";

export function useBoardTab() {
  const board = boardFromSearch(useAddressSearch());
  function selectTab(next: TabId) {
    navigateSearch((search) => searchForTab(search, next));
  }
  return { board, selectTab };
}
