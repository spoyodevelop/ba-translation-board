// 내리기 요청 폼으로 받은 원문 주소로 글을 목록에서 내린다. --undo를 주면 되돌린다.
// 조회 API는 CDN에 최대 5분(만료 뒤 갱신 중에는 그보다 조금 더) 캐시되므로 바로 사라지지 않을 수 있다.
import { openTursoDatabaseFromEnv } from "../src/database/connection.ts";
import { createHiddenPostRepository } from "../src/database/hiddenPosts.ts";
import { postIdFromUrl } from "../src/shared/sites.ts";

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
  const hiddenPosts = createHiddenPostRepository(client);
  for (const id of ids) {
    // 맞는 글인지 사람이 확인할 수 있게 제목을 보여 준다. 기본 키로 한 행만 읽는다.
    const stored = await client.execute({
      sql: "SELECT title, board FROM posts WHERE id = ?",
      args: [id],
    });
    const row = stored.rows[0];
    const label = row ? `${id} [${row.board}] ${row.title}` : `${id} (아직 수집되지 않은 글)`;
    if (undo) {
      const changed = await hiddenPosts.unhide(id);
      console.log(`${changed ? "되돌림" : "숨긴 적 없음"}: ${label}`);
    } else {
      const changed = await hiddenPosts.hide(id, Date.now());
      console.log(`${changed ? "숨김" : "이미 숨김"}: ${label}`);
    }
  }
} finally {
  client.close();
}
