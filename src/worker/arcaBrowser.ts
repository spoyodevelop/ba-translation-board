import { parse } from "node-html-parser";
import type { Browser } from "puppeteer-core";
import type { Post } from "../shared/post.ts";
import { siteAddresses } from "../shared/sites.ts";
import type { BoardConfig } from "../shared/boards.ts";
import {
  httpError,
  isBlockedPage,
  SourceRequestError,
} from "../sources/requestError.ts";
import type { WorkerLog } from "./log.ts";
import { createPageFetch } from "./pageFetch.ts";

const browserReadyTimeoutMs = 45_000;
const arcaOrigin = new URL(siteAddresses.arca.origin).origin;

type ArcaWindow = typeof globalThis & { ArcaSocket?: WebSocket };

// 브라우저의 첫 탭을 아카 목록에 두고 새 글 알림을 듣는다. 브라우저를 닫는 일은 띄운 쪽이 맡는다.
export async function startArcaBrowser(deps: {
  browser: Browser;
  // 브라우저를 처음 띄울 목록이다. 이 목록의 첫 페이지는 첫 수집에 재사용한다.
  initialBoard: BoardConfig;
  signal?: AbortSignal;
  onNewArticles: () => void;
  log: WorkerLog;
}) {
  deps.signal?.throwIfAborted();
  const pages = await deps.browser.pages();
  const page = pages[0] || (await deps.browser.newPage());
  // 복원된 탭이 뒤로 밀리면 사이트가 웹소켓 재연결을 멈춘다.
  for (const other of pages.slice(1)) await other.close();
  await page.bringToFront();
  const cdp = await page.createCDPSession();
  const socketIds = new Set<string>();
  await cdp.send("Network.enable");
  cdp.on("Network.webSocketCreated", ({ requestId, url }) => {
    if (url === "wss://arca.live/arcalive") socketIds.add(requestId);
  });
  cdp.on("Network.webSocketHandshakeResponseReceived", (event) => {
    if (!socketIds.has(event.requestId)) return;
    if (event.response.status !== 101) return;
    deps.log({ event: "arca-socket-connected" });
    // 연결이 끊긴 사이의 글도 다음 수집에서 보충한다.
    deps.onNewArticles();
  });
  cdp.on("Network.webSocketFrameReceived", ({ requestId, response }) => {
    if (!socketIds.has(requestId)) return;
    if (response.payloadData.split("|")[0] !== "na") return;
    deps.log({ event: "arca-new-article" });
    deps.onNewArticles();
  });
  cdp.on("Network.webSocketClosed", ({ requestId }) => {
    socketIds.delete(requestId);
  });
  cdp.on("Network.webSocketFrameError", ({ requestId, errorMessage }) => {
    if (socketIds.has(requestId))
      deps.log({ event: "arca-socket-error", error: errorMessage });
  });
  const initialListUrl = siteAddresses.arca.listUrl(deps.initialBoard);
  await page.goto(initialListUrl.href, {
    waitUntil: "domcontentloaded",
    timeout: browserReadyTimeoutMs,
  });
  // 웹소켓은 새 글 알림용이고 수집은 10분 주기로도 돈다. 사이트 웹소켓 서버가 503을 내는 동안
  // 연결까지 기다리면 시작이 실패해 PM2 재시작이 반복되고 디시 수집까지 멈추므로 목록만 기다린다.
  // 나중에 연결되면 사이트 코드가 재연결하고, 연결 이벤트가 빠진 글을 보충한다.
  await page.waitForFunction(() => !!document.querySelector("a.vrow"), {
    timeout: browserReadyTimeoutMs,
    polling: 200,
    signal: deps.signal,
  });
  // 시작할 때 이미 읽은 목록을 첫 수집에 재사용한다.
  let initialListing: string | null = await page.content();
  const socketOpen = await page.evaluate(
    () => (globalThis as ArcaWindow).ArcaSocket?.readyState === 1,
  );
  deps.log({ event: "arca-browser-ready", socketOpen });

  const pageFetch = createPageFetch({ page, origin: arcaOrigin });
  const request: typeof fetch = async (input, init) => {
    const original = new Request(input, init);
    const url = new URL(original.url);
    const firstListing =
      url.pathname === initialListUrl.pathname &&
      url.searchParams.get("category") === deps.initialBoard.arcaCategory &&
      (url.searchParams.get("p") || "1") === "1";
    if (firstListing && initialListing !== null) {
      const html = initialListing;
      initialListing = null;
      return new Response(html, { headers: { "Content-Type": "text/html" } });
    }
    return pageFetch(original);
  };

  async function fetchBody(post: Post, signal: AbortSignal) {
    if (post.source !== "arca" || !/^\d+$/.test(post.sourceId))
      throw new Error("아카 글 번호가 필요합니다.");
    const response = await request(siteAddresses.arca.postUrl(post.sourceId), {
      signal,
    });
    if (!response.ok) throw httpError("아카 본문 요청 실패", response);
    const html = await response.text();
    if (isBlockedPage(html))
      throw new SourceRequestError(
        "아카 본문에서 차단 안내를 받았습니다.",
        "blocked",
        response.status,
      );
    const body = parse(html).querySelector(".article-content");
    if (!body)
      throw new SourceRequestError(
        "아카 글 페이지에 본문이 없습니다.",
        "missing-body",
        response.status,
      );
    return body.innerHTML;
  }

  return { request, fetchBody };
}
