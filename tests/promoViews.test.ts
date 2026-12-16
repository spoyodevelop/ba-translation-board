import assert from "node:assert/strict";
import test from "node:test";
import { promosShownOnce, promoViews } from "../src/promo/promoViews.ts";
import type { Promo } from "../src/promo/types.ts";

const now = Date.parse("2026-12-28T12:00:00+09:00");
const promo = (id: string, extra: Partial<Promo>): Promo => ({
  id,
  title: id,
  publishedAt: "2026-12-27T00:00:00.000Z",
  links: [],
  imageUrl: null,
  event: null,
  mailOrder: null,
  ...extra,
});
const summary = (promos: Promo[]) =>
  promoViews(promos, now, () => false).map((view) => [view.id, view.promos.map((item) => item.id)]);

test("통판은 마감과 상관없이 받은 순서 그대로 보여 주고 끝난 통판은 뺀다", () => {
  const views = summary([
    promo("모름", { mailOrder: { formUrl: "", deadline: null } }),
    promo("나중", { mailOrder: { formUrl: "", deadline: "2027-01-14" } }),
    promo("먼저", { mailOrder: { formUrl: "", deadline: "2026-12-29" } }),
    promo("마감", { mailOrder: { formUrl: "", deadline: "2026-12-27" } }),
  ]);
  assert.deepEqual(views[1], ["mail-order", ["모름", "나중", "먼저"]]);
});

test("다가오는 행사만 부스 번호 순서로 묶고 빈 보기는 만들지 않는다", () => {
  const at = (eventId: string, booth: string | null) => ({ event: { eventId, booth } });
  const views = summary([
    promo("번호 없음", at("comicworld-341", null)),
    promo("C", at("comicworld-341", "AF10")),
    promo("B", at("comicworld-341", "AA01~02")),
    promo("지난 행사", at("comicworld-2026-12", "AG11")),
  ]);
  assert.deepEqual(views.slice(1), [["comicworld-341", ["B", "C", "번호 없음"]]]);
});

test("관심 작가는 전체 바로 뒤에 두고 없으면 만들지 않는다", () => {
  const promos = [promo("a", {}), promo("b", {})];
  const ids = promoViews(promos, now, (item) => item.id === "b").map((view) => view.id);
  assert.deepEqual(ids, ["all", "favorite"]);
  assert.deepEqual(summary(promos), [["all", ["a", "b"]]]);
});

test("같은 홍보는 한 페이지에서 처음 나온 글에만 붙인다", () => {
  const [a, b] = [promo("a", {}), promo("b", {})];
  assert.deepEqual(promosShownOnce([null, a, a, b, a]), [null, a, null, b, null]);
});
