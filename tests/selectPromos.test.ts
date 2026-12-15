import assert from "node:assert/strict";
import test from "node:test";
import { promoExpiresAt } from "../src/promo/lifetime.ts";
import { createPromos, groupPromoCards } from "../src/promo/promoCards.ts";
import { selectPromos } from "../src/promo/selectPromos.ts";
import type { ListedPost, Source } from "../src/shared/post.ts";

function post(source: Source, no: number, author: string, title: string, minute: number): ListedPost {
  return {
    id: `${source}-${no}`,
    source,
    sourceId: String(no),
    title,
    url: `https://example.com/${source}/${no}`,
    author,
    authorId: null,
    publishedAt: new Date(Date.UTC(2026, 11, 15, 0, minute)).toISOString(),
    duplicateGroupId: null,
  };
}
const ids = (groups: ListedPost[][]) => groups.map((group) => group.map((item) => item.id));

test("양쪽에 올린 같은 홍보는 닉네임이 달라도 하나로 묶는다", () => {
  const groups = selectPromos(
    [
      post("arca", 1, "작가A", "[12서코/통판] 예시 굿즈 통판 홍보", 0),
      post("dc", 2, "작가B", "[12서코/통판] 예시 굿즈 통판 홍보", 3),
    ],
  );
  assert.deepEqual(ids(groups), [["dc-2", "arca-1"]]);
});

test("작가마다 최근 홍보만 남기고 여러 사람이 쓰는 기본 닉네임은 뺀다", () => {
  const groups = selectPromos(
    [
      post("dc", 1, "작가A", "부스 준비 끝났어요", 0),
      post("dc", 2, "작가A", "남은 회지 통판합니다", 600),
      post("dc", 4, "ㅇㅇ", "굿즈 통판", 800),
    ],
  );
  assert.deepEqual(ids(groups), [["dc-2"]]);
});

test("사이트가 다르면 닉네임이 같아도 제목이 다른 홍보를 합치지 않는다", () => {
  const groups = selectPromos(
    [
      post("arca", 1, "작가A", "예시 회지 통판", 0),
      post("dc", 2, "작가A", "새 굿즈 나왔어요", 5),
    ],
  );
  assert.deepEqual(ids(groups), [["dc-2"], ["arca-1"]]);
});

test("홍보는 30일 뒤에 내리고 통판 마감이 더 늦으면 마감일이 끝날 때까지 둔다", () => {
  const posted = "2026-12-15T00:00:00.000Z";
  const order = (deadline: string | null) => ({ formUrl: "", deadline });
  const lifetimeEnd = Date.parse("2027-01-14T00:00:00.000Z");
  assert.equal(promoExpiresAt(posted, null), lifetimeEnd);
  assert.equal(promoExpiresAt(posted, order(null)), lifetimeEnd);
  assert.equal(promoExpiresAt(posted, order("2026-12-20")), lifetimeEnd);
  assert.equal(promoExpiresAt(posted, order("2027-01-31")), Date.parse("2027-02-01T00:00:00+09:00"));
});

test("제목이 달라도 판매 폼이 같은 글은 한 카드로 묶는다", () => {
  const withForm = (item: ListedPost, formUrl: string | null) => ({
    ...item,
    mailOrder: formUrl === null ? null : { formUrl, deadline: null },
  });
  const cards = groupPromoCards([
    withForm(post("arca", 1, "작가A", "예시 회지 통판", 0), "form-1"),
    withForm(post("dc", 2, "작가B", "새 굿즈 나왔어요", 5), "form-1"),
    withForm(post("dc", 3, "작가C", "다른 홍보", 9), null),
  ]);
  assert.deepEqual(ids(cards), [["dc-3"], ["dc-2", "arca-1"]]);
});

test("카드는 최근 글이 대표하고 없는 정보는 함께 묶인 글에서 채운다", () => {
  const mailOrder = { formUrl: "form-1", deadline: null };
  const event = { eventId: "comicworld-341", booth: "AA01" };
  const [card, ...rest] = createPromos([
    { ...post("arca", 1, "작가A", "예시 회지 통판", 0), mailOrder, event, imageUrl: "/a.webp" },
    { ...post("dc", 2, "작가B", "새 굿즈 나왔어요", 5), mailOrder, event: null, imageUrl: null },
  ]);
  assert.equal(rest.length, 0);
  assert.deepEqual([card.id, card.imageUrl, card.event], ["dc-2", "/a.webp", event]);
  assert.deepEqual(card.links.map((link) => link.source), ["dc", "arca"]);
});

test("양쪽에 올린 홍보는 나중에 올린 시각을 보여 줘서 카드가 시각 순서대로 놓인다", () => {
  const facts = { event: null, mailOrder: null, imageUrl: null };
  const cards = createPromos([
    { ...post("dc", 1, "작가A", "[12서코/통판] 예시 굿즈 통판 홍보", 0), ...facts },
    { ...post("arca", 2, "작가A", "[12서코/통판] 예시 굿즈 통판 홍보", 9), ...facts },
    { ...post("dc", 3, "작가B", "예시 회지 소식", 5), ...facts },
  ]);
  assert.deepEqual(
    cards.map((card) => [card.id, card.publishedAt]),
    [
      ["dc-1", "2026-12-15T00:09:00.000Z"],
      ["dc-3", "2026-12-15T00:05:00.000Z"],
    ],
  );
});
