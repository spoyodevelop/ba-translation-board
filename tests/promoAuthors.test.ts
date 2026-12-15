import assert from "node:assert/strict";
import test from "node:test";
import { createPromoAuthorResolver } from "../src/promo/promoAuthors.ts";
import type { Post, Source } from "../src/shared/post.ts";

const post = (source: Source, no: number, author: string): Post => ({
  id: `${source}-${no}`,
  source,
  sourceId: String(no),
  title: "그림",
  url: "",
  author,
  publishedAt: "2026-12-15T00:00:00.000Z",
  duplicateGroupId: null,
});
const link = { source: "arca" as const, author: "작가A", title: "", url: "" };

test("같은 작품을 양쪽에 올린 적이 있는 같은 닉네임은 반대 사이트와도 잇는다", () => {
  const resolve = createPromoAuthorResolver(
    [post("arca", 1, "작가A"), post("dc", 2, "작가A")],
    [{ firstId: "arca-1", secondId: "dc-2" }],
  );
  assert.deepEqual(resolve([link]), ["arca 작가a", "dc 작가a"]);
});

test("닉네임만 같거나 짝지어진 글의 닉네임이 다르면 잇지 않는다", () => {
  const sameNickOnly = createPromoAuthorResolver(
    [post("arca", 1, "작가A"), post("dc", 2, "작가A")],
    [],
  );
  assert.deepEqual(sameNickOnly([link]), ["arca 작가a"]);
  const otherNick = createPromoAuthorResolver(
    [post("arca", 1, "작가A"), post("dc", 2, "작가B")],
    [{ firstId: "arca-1", secondId: "dc-2" }],
  );
  assert.deepEqual(otherNick([link]), ["arca 작가a"]);
});
