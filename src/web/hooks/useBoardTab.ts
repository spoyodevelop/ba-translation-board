import { boardFromSearch, searchForBoard } from "../boardAddress.ts";
import type { Board } from "../../shared/boards.ts";
import { navigateSearch, useAddressSearch } from "./useAddressSearch.ts";

export function useBoardTab() {
  const board = boardFromSearch(useAddressSearch());
  function selectBoard(next: Board) {
    navigateSearch((search) => searchForBoard(search, next));
  }
  return { board, selectBoard };
}
