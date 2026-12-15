import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { openTursoDatabase } from "../src/database/connection.ts";
import { createPromoRepository } from "../src/database/promos.ts";
import type { NewPromo } from "../src/database/promos.ts";
import { migrateTursoDatabase } from "../src/database/schema.ts";
import { createPromosApi, publicPromos } from "../src/server/promosApi.ts";
import { createPromosCacheApi } from "../src/server/promosCacheApi.ts";
import { promoListRefreshFromEnv } from "../src/worker/promoListCache.ts";
import type { Source } from "../src/shared/post.ts";

const now = Date.parse("2026-12-16T00:00:00.000Z");
const formUrl = "https://witchform.com/payform/?uuid=ABCDEFGHIJ";

const newPromo = (source: Source, no: number, author: string, extra: Partial<NewPromo> = {}): NewPromo => ({
  id: `${source}-${no}`,
  source,
  sourceId: String(no),
  title: `예시 홍보 ${no}`,
  url: `https://example.com/${no}`,
  author,
  authorId: "secret-id",
  publishedAt: new Date(now - no * 60_000).toISOString(),
  duplicateGroupId: null,
  expiresAt: now + 1000,
  event: null,
  mailOrder: null,
  hasImage: true,
  ...extra,
});

test("조회 응답은 카드로 묶고 숨긴 글, 지난 글, 작성자 아이디를 뺀다", async () => {
  const directory = await mkdtemp(join(tmpdir(), "promos-api-"));
  const client = openTursoDatabase({ url: pathToFileURL(join(directory, "test.db")).href });
  try {
    await migrateTursoDatabase(client);
    const promos = createPromoRepository(client);
    const mailOrder = { formUrl, deadline: null };
    await promos.add(newPromo("dc", 1, "작가A", { mailOrder }));
    await promos.add(newPromo("arca", 2, "작가B", { mailOrder }));
    await promos.add(newPromo("dc", 3, "작가C"));
    await promos.add(newPromo("dc", 4, "작가D", { expiresAt: now }));
    await promos.markImageStored("arca-2", "https://example.com/arca-2.webp");
    await client.execute("INSERT INTO hidden_posts(post_id, hidden_at) VALUES ('dc-3', 1)");

    const shown = publicPromos(await promos.list(), now);
    assert.deepEqual(shown.map((promo) => promo.id), ["dc-1"]);
    assert.deepEqual(shown[0].links.map((link) => link.source), ["dc", "arca"]);
    assert.equal(shown[0].imageUrl, "https://example.com/arca-2.webp");
    assert.doesNotMatch(JSON.stringify(shown), /secret-id/);
  } finally {
    client.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test("홍보 API는 응답을 함께 캐시하고, 캐시를 비켜 가는 주소는 DB를 읽지 않고 거절한다", async (context) => {
  context.mock.method(console, "error", () => {});
  let reads = 0;
  let fail = false;
  const server = createServer(
    createPromosApi({
      async load() {
        reads += 1;
        if (fail) throw new Error("private database details");
        return [];
      },
    }),
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = `http://127.0.0.1:${address.port}/api/promos`;
  try {
    const response = await fetch(url);
    assert.deepEqual(await response.json(), []);
    assert.equal(
      response.headers.get("vercel-cdn-cache-control"),
      "public, s-maxage=3600, stale-while-revalidate=1800",
    );
    assert.equal(response.headers.get("vercel-cache-tag"), "promos");
    const bypass = await fetch(`${url}?x=1`);
    assert.equal(bypass.status, 400);
    assert.equal(bypass.headers.get("vercel-cdn-cache-control"), null);
    assert.equal((await fetch(url, { method: "POST" })).status, 405);
    assert.equal(reads, 1);
    fail = true;
    const unavailable = await fetch(url);
    assert.equal(unavailable.status, 503);
    assert.equal(unavailable.headers.get("vercel-cdn-cache-control"), null);
    assert.doesNotMatch(await unavailable.text(), /private database/);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

test("비밀 값이 맞는 요청만 홍보 목록 캐시를 버린다", async (context) => {
  context.mock.method(console, "error", () => {});
  let purges = 0;
  let fail = false;
  const deps = {
    secret: "test-secret" as string | undefined,
    async purge() {
      if (fail) throw new Error("purge failed");
      purges += 1;
    },
  };
  const server = createServer(createPromosCacheApi(deps));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = `http://127.0.0.1:${address.port}/api/promos-cache`;
  const refreshWith = (secret: string) =>
    promoListRefreshFromEnv({ PROMOS_CACHE_URL: url, PROMOS_CACHE_SECRET: secret })!;
  try {
    await refreshWith("test-secret")();
    assert.equal(purges, 1);
    await assert.rejects(refreshWith("wrong")(), /HTTP 401/);
    assert.equal((await fetch(url, { method: "DELETE" })).status, 401);
    assert.equal((await fetch(url)).status, 405);
    fail = true;
    await assert.rejects(refreshWith("test-secret")(), /HTTP 503/);
    // 서버에 비밀 값을 넣지 않았으면 빈 값으로도 통과하지 못한다.
    deps.secret = undefined;
    const empty = await fetch(url, { method: "DELETE", headers: { Authorization: "Bearer " } });
    assert.equal(empty.status, 401);
    assert.equal(purges, 1);
  } finally {
    server.closeAllConnections();
    server.close();
  }
  assert.equal(promoListRefreshFromEnv({}), null);
  assert.throws(() => promoListRefreshFromEnv({ PROMOS_CACHE_URL: url }), /함께 설정/);
});
