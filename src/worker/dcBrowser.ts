import type { Browser, Page } from "puppeteer-core";
import { siteAddresses } from "../shared/sites.ts";
import { createPageFetch } from "./pageFetch.ts";

const dcOrigin = new URL(siteAddresses.dc.origin).origin;
// 요청을 보낼 출처의 문서만 있으면 된다. 갤러리 페이지는 광고 스크립트가 오래 돌며 메모리를 쓰므로
// 스크립트 없는 텍스트 문서를 연다.
const dcDocumentUrl = `${dcOrigin}/robots.txt`;
const documentTimeoutMs = 30_000;

// 디시 글 페이지는 Node 요청에 Cloudflare 확인 화면(403)을 낸다. 같은 브라우저의 별도 창에서 요청을 보낸다.
// 디시가 응답하지 않아도 worker 시작과 아카 수집이 멈추지 않도록, 문서는 첫 요청 때 연다.
// 브라우저를 닫는 일은 띄운 쪽이 맡는다.
export async function openDcBrowser(deps: { browser: Browser }) {
  // 탭으로 열면 아카 탭이 뒤로 밀려 아카 웹소켓 재연결이 멈추므로 뒤쪽 창으로 연다.
  const page = await deps.browser.newPage({ type: "window", background: true });
  let opening: Promise<void> | null = null;

  function onDcDocument(target: Page) {
    return new URL(target.url()).origin === dcOrigin;
  }

  async function ensureDocument() {
    if (onDcDocument(page)) return;
    opening ||= page
      .goto(dcDocumentUrl, {
        waitUntil: "domcontentloaded",
        timeout: documentTimeoutMs,
      })
      .then(() => {})
      .finally(() => {
        opening = null;
      });
    await opening;
  }

  return {
    request: createPageFetch({ page, origin: dcOrigin, ensureDocument }),
  };
}
