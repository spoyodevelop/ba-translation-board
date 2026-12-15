import { boardConfigs } from "../shared/boards.ts";
import type { BoardConfig } from "../shared/boards.ts";

// 홍보글 목록이다. 글을 목록으로 보여 주지 않고 작품 묶음도 판정하지 않아 Board에는 넣지 않고,
// 목록 요청과 해석에 필요한 값만 창작 설정에 얹는다.
export const promoListing: BoardConfig = {
  ...boardConfigs.creative,
  label: "홍보",
  arcaCategory: "Comiket",
  dcSearchHead: "150",
  dcHeadLabel: "홍보",
};
