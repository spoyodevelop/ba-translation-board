import assert from "node:assert/strict";
import test from "node:test";
import { createPromoFinder } from "../src/promo/promoAuthors.ts";
import type { Promo } from "../src/promo/types.ts";
import type { Post, Source } from "../src/shared/post.ts";

const post = (source: Source, no: number, author: string | null): Post => ({
  id: `${source}-${no}`,
  source,
  sourceId: String(no),
  title: "그림",
  url: "",
  author,
  publishedAt: "2026-12-15T00:00:00.000Z",
  duplicateGroupId: null,
});
const promo = (id: string, source: Source, author: string): Promo => ({
  id,
  title: id,
  publishedAt: "2026-12-15T00:00:00.000Z",
  links: [{ source, author, title: id, url: "" }],
  imageUrl: null,
  event: null,
  mailOrder: null,
});
const pair = [{ firstId: "arca-1", secondId: "dc-2" }];

test("홍보를 올린 작성자의 글에 잇고, 작성자를 모르는 글은 건너뛴다", () => {
  const find = createPromoFinder([promo("a", "arca", "작가A")], { posts: [], automaticEdges: [] });
  assert.equal(find([post("dc", 9, null), post("arca", 8, " 작가a ")])?.id, "a");
  assert.equal(find([post("arca", 7, "작가B")]), null);
});

test("같은 작품을 양쪽에 올린 적이 있는 같은 닉네임은 반대 사이트와도 잇는다", () => {
  const posts = [post("arca", 1, "작가A"), post("dc", 2, "작가A")];
  const find = createPromoFinder([promo("a", "arca", "작가A")], { posts, automaticEdges: pair });
  assert.equal(find([post("dc", 3, "작가A")])?.id, "a");
});

test("닉네임만 같거나 짝지어진 글의 닉네임이 다르면 잇지 않는다", () => {
  const promos = [promo("a", "arca", "작가A")];
  const sameNick = [post("arca", 1, "작가A"), post("dc", 2, "작가A")];
  const otherNick = [post("arca", 1, "작가A"), post("dc", 2, "작가B")];
  const unpaired = createPromoFinder(promos, { posts: sameNick, automaticEdges: [] });
  const renamed = createPromoFinder(promos, { posts: otherNick, automaticEdges: pair });
  assert.equal(unpaired([post("dc", 3, "작가A")]), null);
  assert.equal(renamed([post("dc", 3, "작가B")]), null);
});

test("반대 사이트로 이은 홍보보다 그 작성자가 직접 올린 홍보가 먼저다", () => {
  const posts = [post("arca", 1, "작가A"), post("dc", 2, "작가A")];
  const promos = [promo("a", "arca", "작가A"), promo("d", "dc", "작가A")];
  const find = createPromoFinder(promos, { posts, automaticEdges: pair });
  assert.equal(find([post("dc", 3, "작가A")])?.id, "d");
  assert.equal(find([post("arca", 4, "작가A")])?.id, "a");
});
