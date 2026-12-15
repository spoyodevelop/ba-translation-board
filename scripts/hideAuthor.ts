// 작성자 본인이 내리기 요청 폼으로 글 전체를 내려 달라고 하면, 받은 원문 주소로 그 글의 작성자를 찾아 숨긴다.
// 숨기기 전에 그 작성자의 저장된 글을 보여 주고 확인을 받는다. --undo를 주면 되돌린다.
// 그 작성자의 홍보도 함께 숨겨지고, Blob의 썸네일은 worker가 다음 홍보 수집(45분 간격) 때 지운다.
// 홍보 탭에는 바로 반영하고, 번역·창작 조회 API는 CDN에 최대 5분(만료 뒤 갱신 중에는 그보다 조금 더) 캐시되므로 바로 바뀌지 않을 수 있다.
import type { Client } from "@libsql/client";
import { openTursoDatabaseFromEnv } from "../src/database/connection.ts";
import { createHiddenAuthorRepository, hiddenAuthorKey } from "../src/database/hiddenAuthors.ts";
import { postFromRow } from "../src/database/posts.ts";
import { createPromoRepository } from "../src/database/promos.ts";
import { postIdFromUrl } from "../src/shared/sites.ts";
import { confirm } from "./confirm.ts";
import { refreshPromoList } from "./refreshPromoList.ts";

const previewLimit = 10;

async function run(client: Client, url: string, undo: boolean): Promise<boolean> {
  const id = postIdFromUrl(url);
  if (id === null) {
    console.error(`글 주소로 읽을 수 없습니다: ${url}`);
    return false;
  }
  const stored = await client.execute({ sql: "SELECT * FROM posts WHERE id = ?", args: [id] });
  // 홍보만 올린 작성자는 글 표에 없다.
  const post = stored.rows[0]
    ? postFromRow(stored.rows[0])
    : await createPromoRepository(client).get(id);
  if (!post) {
    console.error(`아직 수집되지 않은 글이라 작성자를 알 수 없습니다: ${id}`);
    return false;
  }
  const key = hiddenAuthorKey(post);
  if (key === null) {
    console.error(`작성자를 특정할 수 없는 글입니다(디시 유동 등): ${id} ${post.author ?? ""}`);
    return false;
  }

  const hiddenAuthors = createHiddenAuthorRepository(client);
  const author = `${post.source} ${post.author ?? ""} (${key})`;
  if (undo) {
    const changed = await hiddenAuthors.unhide(post.source, key);
    console.log(`${changed ? "되돌림" : "숨긴 적 없음"}: ${author}`);
    await refreshPromoList();
    return true;
  }

  const posts = await hiddenAuthors.listPosts(post.source, key);
  const counts = new Map<string, number>();
  for (const p of posts) counts.set(p.board, (counts.get(p.board) ?? 0) + 1);
  const byBoard = [...counts].map(([board, count]) => `${board} ${count}개`);
  console.log(`작성자: ${author}`);
  console.log(`저장된 글 ${posts.length}개를 숨깁니다 (${byBoard.join(", ")}). 홍보와 앞으로 올라올 글도 숨겨집니다.`);
  for (const p of posts.slice(0, previewLimit))
    console.log(`  ${p.publishedAt.slice(0, 10)} [${p.board}] ${p.title}`);
  if (posts.length > previewLimit) console.log(`  … 외 ${posts.length - previewLimit}개`);

  if (!(await confirm("이 작성자의 글을 모두 숨길까요?"))) {
    console.log("취소했습니다.");
    return true;
  }
  const changed = await hiddenAuthors.hide(post.source, key, Date.now());
  console.log(`${changed ? "숨김" : "이미 숨김"}: ${author}`);
  await refreshPromoList();
  return true;
}

const args = process.argv.slice(2);
const undo = args.includes("--undo");
const urls = args.filter((arg) => arg !== "--undo");
if (urls.length !== 1) {
  console.error("사용법: npm run authors:hide -- [--undo] <그 작성자가 쓴 글의 원문 주소>");
  process.exit(1);
}
const client = openTursoDatabaseFromEnv();
try {
  if (!(await run(client, urls[0], undo))) process.exitCode = 1;
} finally {
  client.close();
}
