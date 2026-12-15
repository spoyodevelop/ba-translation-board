// 홍보글 본문에서 통판을 찾는다. 제목은 농담처럼 쓰는 일이 많아 판매 폼 링크가 있는지로 본다.
// 2026-12-16 홍보 40건에서 판매 글 37건은 모두 폼 링크가 있었고, 앱·팬게임 글 3건에는 없었다.
export type MailOrder = {
  // 작가가 글에 올린 판매 폼 주소다. 같은 폼이면 같은 홍보로 묶는 키로도 쓴다.
  formUrl: string;
  // 한국 날짜이고 그날까지 받는다. 본문에서 하나로 정해지지 않으면 null이다.
  deadline: string | null;
};

// 글의 주소를 그대로 쓰지 않고 폼 번호만 뽑아 주소를 다시 만든다. 다른 사이트 주소나 추적 값이 섞이지 않고,
// 작가가 어떤 모양으로 적었든 같은 폼이면 같은 주소가 된다.
const payForm = /witchform\.com\/(?:payform\/|formViewer\/payform\.php)(?:\?uuid=)?([A-Z0-9]{6,20})(?![A-Za-z0-9])/;
const depositForm = /witchform\.com\/deposit_form\/(\d+)/;

function findFormUrl(html: string): string | null {
  const pay = payForm.exec(html);
  if (pay) return `https://witchform.com/payform/?uuid=${pay[1]}`;
  const deposit = depositForm.exec(html);
  if (deposit) return `https://witchform.com/deposit_form/${deposit[1]}`;
  return null;
}

const monthDay = String.raw`(\d{1,2})\s*(?:월\s*|\/\s*)(\d{1,2})\s*일?`;
const deadlinePatterns = [
  new RegExp(`${monthDay}\\s*(?:자정\\s*)?(?:까지|마감)`, "g"),
  new RegExp(`기간[^.!?]{0,20}~\\s*${monthDay}`, "g"),
];

const koreanDate = (time: number) => new Date(time + 9 * 60 * 60_000).toISOString().slice(0, 10);

// 글에는 연도를 적지 않으므로 올린 날 뒤로 처음 오는 날짜로 읽는다.
function nextDate(month: number, day: number, postedDate: string): string | null {
  const year = Number(postedDate.slice(0, 4));
  for (const candidateYear of [year, year + 1]) {
    const date = new Date(Date.UTC(candidateYear, month - 1, day));
    const isRealDate = date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
    if (!isRealDate) return null;
    const text = date.toISOString().slice(0, 10);
    if (text >= postedDate) return text;
  }
  return null;
}

const maxOrderDays = 90;

export function findMailOrder(body: {
  html: string;
  text: string;
  publishedAt: string;
}): MailOrder | null {
  const formUrl = findFormUrl(body.html);
  if (formUrl === null) return null;
  const postedDate = koreanDate(Date.parse(body.publishedAt));
  const dates = new Set<string>();
  for (const pattern of deadlinePatterns) {
    for (const [, month, day] of body.text.matchAll(pattern)) {
      const date = nextDate(Number(month), Number(day), postedDate);
      if (date) dates.add(date);
    }
  }
  // 예약·배송 날짜가 섞여 둘 이상이면 어느 것이 마감인지 짐작하지 않는다.
  if (dates.size !== 1) return { formUrl, deadline: null };
  const [deadline] = dates;
  const days = (Date.parse(deadline) - Date.parse(postedDate)) / (24 * 60 * 60_000);
  return { formUrl, deadline: days <= maxOrderDays ? deadline : null };
}

export function isMailOrderOpen(order: MailOrder, now: number): boolean {
  return order.deadline === null || koreanDate(now) <= order.deadline;
}
