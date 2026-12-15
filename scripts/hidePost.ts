// 내리기 요청 폼으로 받은 원문 주소로 글을 목록에서 내린다. 숨기기 전에 대상 글을 보여 주고 확인을 받는다.
// --undo를 주면 되돌린다.
// 홍보글이면 Blob의 썸네일은 worker가 다음 홍보 수집(45분 간격) 때 지운다.
// 홍보 탭에는 바로 반영하고, 번역·창작 조회 API는 CDN에 최대 5분(만료 뒤 갱신 중에는 그보다 조금 더) 캐시되므로 바로 바뀌지 않을 수 있다.
import { openTursoDatabaseFromEnv } from "../src/database/connection.ts";
import { createHiddenPostRepository } from "../src/database/hiddenPosts.ts";
import { createPromoRepository } from "../src/database/promos.ts";
import { postIdFromUrl } from "../src/shared/sites.ts";
import { confirm } from "./confirm.ts";
import { refreshPromoList } from "./refreshPromoList.ts";

const args = process.argv.slice(2);
const undo = args.includes("--undo");
const urls = args.filter((arg) => arg !== "--undo");
if (urls.length === 0) {
  console.error("사용법: npm run posts:hide -- [--undo] <원문 주소>...");
  process.exit(1);
}

const ids: string[] = [];
for (const url of urls) {
  const id = postIdFromUrl(url);
  if (id === null) console.error(`글 주소로 읽을 수 없습니다: ${url}`);
  else ids.push(id);
}
// 하나라도 잘못된 주소가 있으면 아무 글도 바꾸지 않는다.
if (ids.length < urls.length) process.exit(1);

const client = openTursoDatabaseFromEnv();
try {
  // 맞는 글인지 사람이 확인할 수 있게 제목을 보여 준다. 기본 키로 한 행씩만 읽는다.
  const labels = new Map<string, string>();
  const promos = createPromoRepository(client);
  for (const id of ids) {
    const stored = await client.execute({
      sql: "SELECT title, board FROM posts WHERE id = ?",
      args: [id],
    });
    const row = stored.rows[0];
    const promo = await promos.get(id);
    let label = `${id} (아직 수집되지 않은 글)`;
    if (row) label = `${id} [${row.board}] ${row.title}`;
    else if (promo) label = `${id} [홍보] ${promo.title}`;
    labels.set(id, label);
  }

  const hiddenPosts = createHiddenPostRepository(client);
  if (undo) {
    for (const id of ids) {
      const changed = await hiddenPosts.unhide(id);
      console.log(`${changed ? "되돌림" : "숨긴 적 없음"}: ${labels.get(id)}`);
    }
    await refreshPromoList();
  } else {
    console.log(`글 ${ids.length}개를 숨깁니다.`);
    for (const id of ids) console.log(`  ${labels.get(id)}`);
    if (await confirm("숨길까요?")) {
      for (const id of ids) {
        const changed = await hiddenPosts.hide(id, Date.now());
        console.log(`${changed ? "숨김" : "이미 숨김"}: ${labels.get(id)}`);
      }
      await refreshPromoList();
    } else {
      console.log("취소했습니다.");
    }
  }
} finally {
  client.close();
}
