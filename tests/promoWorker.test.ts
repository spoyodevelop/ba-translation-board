import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { openTursoDatabase } from "../src/database/connection.ts";
import { createHiddenAuthorRepository } from "../src/database/hiddenAuthors.ts";
import { createHiddenPostRepository } from "../src/database/hiddenPosts.ts";
import { createWorkerRepositories } from "../src/database/repositories.ts";
import { migrateTursoDatabase } from "../src/database/schema.ts";
import type { WorkerEvent } from "../src/worker/log.ts";
import { createWorkerRuntime } from "../src/worker/runtime.ts";

const minute = 60_000;
const hour = 60 * minute;
const start = Date.parse("2026-12-15T03:00:00Z");
type Listed = { no: number; author: string; title: string; body?: string; at?: number };

const image = await sharp({ create: { width: 600, height: 900, channels: 3, background: "#369" } })
  .png()
  .toBuffer();
const withImage = (no: number, text = "") =>
  `<p>${text}</p><img src="https://dcimg1.dcinside.co.kr/viewimage.php?no=${no}">`;

// 홍보 목록·본문·이미지만 흉내 낸다. 아카 홍보 목록은 막힌 상태로 두어 한쪽 장애에도 이어지는지 함께 본다.
async function withPromoWorker(
  run: (world: {
    dc: Listed[];
    blob: Map<string, Buffer>;
    requests: URL[];
    events: WorkerEvent[];
    // 사이트에 알린 순간마다 DB에 있던 홍보의 이미지 상태다.
    refreshes: string[][];
    fail: { blob: boolean; remove: boolean; refresh: boolean; body: number | null; image: number | null };
    // 본문을 볼 수 없는 디시 글 번호다.
    unreadable: Set<number>;
    client: ReturnType<typeof openTursoDatabase>;
    db: ReturnType<typeof createWorkerRepositories>;
    collectAt(time: number): Promise<void>;
  }) => Promise<void>,
) {
  const directory = await mkdtemp(join(tmpdir(), "promo-worker-"));
  const client = openTursoDatabase({ url: pathToFileURL(join(directory, "test.db")).href });
  const dc: Listed[] = [];
  const blob = new Map<string, Buffer>();
  const requests: URL[] = [];
  const events: WorkerEvent[] = [];
  const refreshes: string[][] = [];
  const fail = { blob: false, remove: false, refresh: false, body: null as number | null, image: null as number | null };
  const unreadable = new Set<number>();
  let time = start;
  const kst = (at: number) =>
    new Date(at + 9 * hour).toISOString().slice(0, 19).replace("T", " ");
  const list = (rows: string) => new Response(`<table>${rows}</table>`);
  const row = (no: number, subject: string, title: string, author: string, at: number) =>
    `<tr class="us-post" data-no="${no}"><td class="gall_subject">${subject}</td>
      <td class="gall_tit"><a href="/mgallery/board/view/?id=projectmx&no=${no}">${title}</a></td>
      <td class="gall_writer" data-nick="${author}" data-uid="uid-${author}"></td>
      <td class="gall_date" title="${kst(at)}"></td></tr>`;
  try {
    await migrateTursoDatabase(client);
    const db = createWorkerRepositories(client, "creative");
    const runtime = createWorkerRuntime({
      client,
      boards: ["creative"],
      loadCreativeAliases: async () => ({ aliases: [], rejected: [] }),
      evaluateTitles: async () => [],
      now: () => time,
      sleep: async () => {},
      log: (event) => events.push(event),
      promos: {
        images: {
          async save(id, webp) {
            if (fail.blob) throw new Error("blob down");
            blob.set(id, webp);
            return `https://blob.example/promo/${id}.webp`;
          },
          async remove(ids) {
            if (fail.remove) throw new Error("blob down");
            for (const id of ids) blob.delete(id);
          },
        },
        async refreshList() {
          if (fail.refresh) throw new Error("site down");
          const images = (await db.promos.list()).map((promo) => promo.image.status);
          refreshes.push(images);
        },
      },
      request: async (input) => {
        const url = new URL((input as Request).url);
        requests.push(url);
        if (url.hostname === "arca.live") return new Response("", { status: 500 });
        if (url.hostname === "dcimg1.dcinside.co.kr") {
          if (fail.image) return new Response("", { status: fail.image });
          return new Response(new Uint8Array(image));
        }
        if (url.pathname.includes("/lists")) {
          if (url.searchParams.get("search_head") === "40")
            return list(row(1, "창작", "그림", "그림작가", start - hour));
          return list(
            dc.map((p) => row(p.no, "홍보", p.title, p.author, p.at ?? start - hour)).join(""),
          );
        }
        if (unreadable.has(Number(url.searchParams.get("no"))))
          return new Response("", { status: 451 });
        if (fail.body) return new Response("", { status: fail.body });
        const post = dc.find((p) => String(p.no) === url.searchParams.get("no"));
        return new Response(`<div class="write_div">${post?.body ?? ""}</div>`);
      },
    });
    await run({
      dc, blob, requests, events, refreshes, fail, unreadable, client, db,
      async collectAt(at) {
        time = at;
        await db.jobs.enqueue({ type: "collect", board: "creative", source: "dc" }, time);
        assert.equal(await runtime.runOne(new AbortController().signal), true);
        assert.equal((await db.jobs.list(1))[0].state, "completed");
      },
    });
  } finally {
    client.close();
    await rm(directory, { recursive: true, force: true });
  }
}

test("새 홍보만 한 번 읽어 정보와 줄인 이미지를 남기고 45분 안에는 다시 보지 않는다", async () => {
  await withPromoWorker(async ({ dc, blob, requests, db, collectAt }) => {
    const form = "https://witchform.com/payform/?uuid=ABCDEFGHIJ";
    dc.push(
      { no: 11, author: "작가A", title: "[12서코/AB12] 예시 회지 통판", body: withImage(11, `12월 20일까지 ${form}`) },
      { no: 12, author: "작가B", title: "예시 소식" },
      { no: 13, author: "ㅇㅇ", title: "예시 홍보", body: withImage(13) },
    );
    await collectAt(start);
    const stored = new Map((await db.promos.list()).map((promo) => [promo.id, promo]));
    assert.deepEqual([...stored.keys()].sort(), ["dc-11", "dc-12"]);
    assert.deepEqual(stored.get("dc-11")?.mailOrder, { formUrl: form, deadline: "2026-12-20" });
    assert.deepEqual(stored.get("dc-11")?.event, { eventId: "comicworld-2026-12", booth: "AB12" });
    assert.deepEqual(stored.get("dc-11")?.image, {
      status: "stored",
      url: "https://blob.example/promo/dc-11.webp",
    });
    assert.deepEqual(stored.get("dc-12")?.image, { status: "missing" });
    const { width, height, format } = await sharp(blob.get("dc-11")!).metadata();
    assert.deepEqual([width, height, format], [320, 400, "webp"]);

    const promoRequests = () =>
      requests.filter((url) => url.searchParams.get("search_head") !== "40").length;
    const first = promoRequests();
    await collectAt(start + 44 * minute);
    assert.equal(promoRequests(), first);
    await collectAt(start + 45 * minute);
    // 이미 저장한 글은 목록(아카·디시) 말고는 다시 요청하지 않는다.
    assert.equal(promoRequests(), first + 2);
  });
});

test("숨긴 글과 작성자, 새 홍보에 밀린 글, 만료된 글의 이미지를 지운다", async () => {
  await withPromoWorker(async ({ dc, blob, client, db, collectAt }) => {
    for (const [no, author] of [[21, "작가A"], [22, "작가B"], [23, "작가C"], [24, "작가D"]] as const)
      dc.push({ no, author, title: `예시 ${no}`, body: withImage(no) });
    await collectAt(start);
    assert.deepEqual([...blob.keys()].sort(), ["dc-21", "dc-22", "dc-23", "dc-24"]);

    await createHiddenPostRepository(client).hide("dc-21", start);
    await createHiddenAuthorRepository(client).hide("dc", "uid-작가B", start);
    dc.push({ no: 25, author: "작가C", title: "새 소식", body: withImage(25), at: start });
    await collectAt(start + hour);
    assert.deepEqual([...blob.keys()].sort(), ["dc-24", "dc-25"]);

    await createHiddenPostRepository(client).unhide("dc-21");
    await collectAt(start + 2 * hour);
    assert.equal(blob.has("dc-21"), true);

    await collectAt(start + 31 * 24 * hour);
    assert.equal(blob.size, 0);
    // 목록에 오래 남아 있어도 다시 모으지 않는다.
    assert.deepEqual(await db.promos.list(), []);
  });
});

test("이미지 삭제에 실패하면 기록을 남겨 다음에 다시 지운다", async () => {
  await withPromoWorker(async ({ dc, blob, fail, db, collectAt }) => {
    dc.push({ no: 31, author: "작가A", title: "예시", body: withImage(31) });
    await collectAt(start);
    fail.remove = true;
    await collectAt(start + 31 * 24 * hour);
    assert.equal(blob.size, 1);
    assert.equal((await db.promos.list()).length, 1);
    fail.remove = false;
    await collectAt(start + 31 * 24 * hour + hour);
    assert.equal(blob.size, 0);
    assert.equal((await db.promos.list()).length, 0);
  });
});

test("Blob이 멈춰도 창작 수집은 성공하고, 오래 멈췄다 돌아와도 이미지를 올린다", async () => {
  await withPromoWorker(async ({ dc, blob, fail, events, requests, db, collectAt }) => {
    dc.push(
      { no: 41, author: "작가A", title: "예시 하나", body: withImage(41) },
      { no: 42, author: "작가B", title: "예시 둘", body: withImage(42) },
    );
    fail.blob = true;
    for (let i = 0; i < 4; i++) await collectAt(start + i * hour);
    assert.ok(events.some((event) => event.event === "promos-error" && event.step === "upload"));
    // 한 번 실패하면 남은 글의 원본 이미지를 받지 않는다.
    assert.equal(requests.filter((url) => url.hostname.startsWith("dcimg")).length, 4);
    assert.ok((await db.promos.list()).some((promo) => promo.image.status === "uploading"));
    fail.blob = false;
    await collectAt(start + 4 * hour);
    assert.equal(blob.size, 2);
  });
});

test("없는 이미지는 세 번까지만 요청하고 본문 요청이 막히면 바로 멈춘다", async () => {
  await withPromoWorker(async ({ dc, fail, requests, db, collectAt }) => {
    dc.push({ no: 51, author: "작가A", title: "예시", body: withImage(51) });
    fail.image = 404;
    for (let i = 0; i < 5; i++) await collectAt(start + i * hour);
    assert.equal(requests.filter((url) => url.hostname.startsWith("dcimg")).length, 3);

    dc.push(
      { no: 52, author: "작가B", title: "예시 둘" },
      { no: 53, author: "작가C", title: "예시 셋" },
    );
    fail.body = 403;
    const bodies = () => requests.filter((url) => url.pathname.includes("/view")).length;
    const before = bodies();
    await collectAt(start + 5 * hour);
    assert.equal(bodies(), before + 1);
    assert.equal((await db.promos.list()).length, 1);
  });
});

test("451인 새 홍보가 있어도 그보다 오래된 홍보를 모은다", async () => {
  await withPromoWorker(async ({ dc, unreadable, db, collectAt }) => {
    dc.push(
      { no: 55, author: "작가A", title: "예시 하나", at: start },
      { no: 54, author: "작가B", title: "예시 둘", at: start - hour },
    );
    unreadable.add(55);
    await collectAt(start);
    assert.deepEqual((await db.promos.list()).map((promo) => promo.id), ["dc-54"]);
  });
});

test("이미지까지 올린 뒤 바뀐 게 있을 때만 사이트에 알리고, 실패하면 다음에 다시 알린다", async () => {
  await withPromoWorker(async ({ dc, refreshes, fail, collectAt }) => {
    dc.push(
      { no: 61, author: "작가A", title: "예시 하나", body: withImage(61) },
      { no: 62, author: "작가B", title: "예시 둘", body: withImage(62) },
    );
    await collectAt(start);
    assert.deepEqual(refreshes, [["stored", "stored"]]);
    await collectAt(start + hour);
    assert.equal(refreshes.length, 1);

    dc.push({ no: 63, author: "작가C", title: "예시 셋", body: withImage(63) });
    fail.refresh = true;
    await collectAt(start + 2 * hour);
    assert.equal(refreshes.length, 1);
    fail.refresh = false;
    await collectAt(start + 3 * hour);
    assert.equal(refreshes.length, 2);
    await collectAt(start + 4 * hour);
    assert.equal(refreshes.length, 2);
  });
});
