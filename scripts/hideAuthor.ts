// 작성자 본인이 내리기 요청 폼으로 글 전체를 내려 달라고 하면, 받은 원문 주소로 그 글의 작성자를 찾아 숨긴다.
// --undo를 주면 되돌린다. 작성자는 이미 수집된 글에서만 알 수 있다.
// 조회 API는 CDN에 최대 5분(만료 뒤 갱신 중에는 그보다 조금 더) 캐시되므로 바로 사라지지 않을 수 있다.
import { openTursoDatabaseFromEnv } from "../src/database/connection.ts";
import { createHiddenAuthorRepository, hiddenAuthorKey } from "../src/database/hiddenAuthors.ts";
import { postFromRow } from "../src/database/posts.ts";
import { postIdFromUrl } from "../src/shared/sites.ts";

const args = process.argv.slice(2);
const undo = args.includes("--undo");
const urls = args.filter((arg) => arg !== "--undo");
if (urls.length !== 1) {
  console.error("사용법: npm run authors:hide -- [--undo] <그 작성자가 쓴 글의 원문 주소>");
  process.exit(1);
}
const id = postIdFromUrl(urls[0]);
if (id === null) {
  console.error(`글 주소로 읽을 수 없습니다: ${urls[0]}`);
  process.exit(1);
}

const client = openTursoDatabaseFromEnv();
try {
  // 기본 키로 한 행만 읽는다. 작성자의 글 수를 세면 글 표 전체를 읽게 되므로 세지 않는다.
  const stored = await client.execute({ sql: "SELECT * FROM posts WHERE id = ?", args: [id] });
  if (!stored.rows[0]) {
    console.error(`아직 수집되지 않은 글이라 작성자를 알 수 없습니다: ${id}`);
    process.exitCode = 1;
  } else {
    const post = postFromRow(stored.rows[0]);
    const key = hiddenAuthorKey(post);
    if (key === null) {
      console.error(`작성자를 특정할 수 없는 글입니다(디시 유동 등): ${id} ${post.author ?? ""}`);
      process.exitCode = 1;
    } else {
      const hiddenAuthors = createHiddenAuthorRepository(client);
      const label = `${post.source} ${post.author ?? ""} (${key}) — 기준 글: ${post.title}`;
      if (undo) {
        const changed = await hiddenAuthors.unhide(post.source, key);
        console.log(`${changed ? "되돌림" : "숨긴 적 없음"}: ${label}`);
      } else {
        const changed = await hiddenAuthors.hide(post.source, key, Date.now());
        console.log(`${changed ? "숨김" : "이미 숨김"}: ${label}`);
      }
    }
  }
} finally {
  client.close();
}
