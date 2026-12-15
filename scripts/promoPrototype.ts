// 홍보 시제품에 쓸 자료를 로컬 .data에만 모은다. 운영 DB와 저장소에는 쓰지 않는다.
// 닉네임과 원본 그림이 들어가므로 결과는 git에 올리지 않는다.
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { parse } from "node-html-parser";
import sharp from "sharp";
import { arcaAppUserAgent } from "../src/arca/constants.ts";
import { findBoothInBody, findEventMention } from "../src/promo/events.ts";
import { findMailOrder } from "../src/promo/mailOrder.ts";
import type { BoardSnapshot } from "../src/database/boardSnapshot.ts";
import { createPromoAuthorResolver } from "../src/promo/promoAuthors.ts";
import { mergeSameForm } from "../src/promo/promoViews.ts";
import { selectPromos } from "../src/promo/selectPromos.ts";
import type { Promo } from "../src/promo/types.ts";
import { boardConfigs } from "../src/shared/boards.ts";
import type { BoardConfig } from "../src/shared/boards.ts";
import type { ListedPost } from "../src/shared/post.ts";
import { sources } from "../src/shared/sites.ts";
import { extractBodyImage } from "../src/sources/extractSources.ts";
import { fetchArticleBody } from "../src/sources/fetchBody.ts";
import { SourceRequestError } from "../src/sources/requestError.ts";
import { createImageDownloader } from "../src/worker/imageDownload.ts";
import { createRemoteCollector } from "../src/worker/remote.ts";
import { createNodeRequest } from "../src/worker/request.ts";

const promoLimit = 40;
const requestPauseMs = 1500;
const directory = new URL("../.data/promo-prototype/", import.meta.url);
const boardFile = new URL("board.json", directory);
const promosFile = new URL("promos.json", directory);

const promoBoard: BoardConfig = {
  ...boardConfigs.creative,
  label: "홍보",
  arcaCategory: "Comiket",
  dcSearchHead: "150",
  dcHeadLabel: "홍보",
};

let requestCount = 0;
const nodeRequest = createNodeRequest();
const request: typeof fetch = async (input, init) => {
  if (requestCount > 0) await sleep(requestPauseMs);
  requestCount++;
  const prepared = new Request(input, init);
  // createNodeRequest는 운영 중인 board의 목록만 앱 요청으로 바꾼다.
  if (new URL(prepared.url).hostname === "arca.live")
    prepared.headers.set("User-Agent", arcaAppUserAgent);
  return nodeRequest(prepared);
};
const download = createImageDownloader(request);

// 규칙을 고쳐 다시 돌릴 때 같은 글을 또 요청하지 않도록 본문을 저장해 둔다.
async function readBody(post: ListedPost): Promise<string> {
  const file = new URL(`bodies/${post.id}.html`, directory);
  if (existsSync(file)) return readFile(file, "utf8");
  const body = await fetchArticleBody(post, request);
  await writeFile(file, body);
  return body;
}

async function createThumbnail(post: ListedPost, body: string): Promise<string | null> {
  const name = `${post.id}.webp`;
  const file = new URL(`images/${name}`, directory);
  const url = `/promo-images/${name}`;
  if (existsSync(file)) return url;
  const imageUrl = extractBodyImage(body, post.url);
  if (!imageUrl) return null;
  const { bytes } = await download(imageUrl);
  // 세로로 긴 메뉴판이 많아, 전체를 줄이는 대신 부스 이름이 있는 위쪽을 잘라 쓴다.
  const thumbnail = await sharp(bytes)
    .rotate()
    .resize(320, 400, { fit: "cover", position: "top" })
    .webp({ quality: 75 })
    .toBuffer();
  await writeFile(file, thumbnail);
  return url;
}

function isBlocked(error: unknown) {
  return error instanceof SourceRequestError && [403, 429].includes(error.status ?? 0);
}

for (const name of ["images/", "bodies/"])
  await mkdir(new URL(name, directory), { recursive: true });
if (!existsSync(boardFile)) {
  const response = await fetch("https://ba-translation-board.vercel.app/api/board?board=creative");
  if (!response.ok) throw new Error(`창작 목록 요청 실패: ${response.status}`);
  await writeFile(boardFile, await response.text());
}

const remote = createRemoteCollector(request);
const listed: ListedPost[] = [];
for (const source of sources) {
  const posts = await remote.list(source, 1, promoBoard);
  console.log(`${source} 목록 ${posts.length}개`);
  listed.push(...posts);
}

const { posts, automaticEdges } = JSON.parse(await readFile(boardFile, "utf8")) as BoardSnapshot;
const authorKeysOf = createPromoAuthorResolver(posts, automaticEdges);
const collected: Promo[] = [];
for (const group of selectPromos(listed, { limit: promoLimit, now: Date.now() })) {
  let body = "";
  let imageUrl: string | null = null;
  try {
    body = await readBody(group[0]);
    imageUrl = await createThumbnail(group[0], body);
  } catch (error) {
    // 차단 신호를 받으면 남은 글도 요청하지 않고 멈춘다.
    if (isBlocked(error)) throw error;
    console.warn(`${group[0].id} 본문·썸네일 실패: ${error instanceof Error ? error.message : error}`);
  }
  const { id, title, publishedAt } = group[0];
  const text = parse(body).structuredText.replace(/\s+/g, " ");
  const links = group.map((post) => ({
    source: post.source,
    author: post.author!,
    title: post.title,
    url: post.url,
  }));
  collected.push({
    id,
    title,
    publishedAt,
    links,
    authorKeys: authorKeysOf(links),
    imageUrl,
    event: findEventMention(title, publishedAt) ?? findBoothInBody(text, publishedAt),
    mailOrder: findMailOrder({ html: body, text, publishedAt }),
  });
}
const promos = mergeSameForm(collected);
await writeFile(promosFile, JSON.stringify(promos, null, 2));

console.log(
  `홍보 ${promos.length}건, 썸네일 ${promos.filter((promo) => promo.imageUrl).length}장, 행사 ${promos.filter((promo) => promo.event).length}건, 통판 ${promos.filter((promo) => promo.mailOrder).length}건, 창작 글 ${posts.length}개, 원본 사이트 요청 ${requestCount}번`,
);
