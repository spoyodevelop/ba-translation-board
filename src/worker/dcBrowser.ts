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
  // 한 창에 탭으로 두면 아카와 디시 중 하나가 숨겨진다. 아카는 숨으면 웹소켓 재연결을 멈추고,
  // 오래 숨은 탭은 Chrome이 얼리거나 버려 페이지 안 요청이 멈출 수 있으므로 둘 다 보이게 창을 따로 연다.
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
