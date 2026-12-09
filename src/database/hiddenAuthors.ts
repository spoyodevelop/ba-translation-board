import type { RepositoryClient } from "./repositoryClient.ts";
import type { StoredPost } from "./types.ts";

// 숨김 목록에서 작성자를 찾는 값이다. 디시 고닉은 닉네임을 바꿔도 같은 아이디라 아이디로 찾고,
// 아카는 목록에 닉네임만 나와 닉네임으로 찾는다. 디시 유동처럼 같은 사람으로 볼 수 없는 글은 null이다.
export function hiddenAuthorKey(
  post: Pick<StoredPost, "source" | "author" | "authorId">,
): string | null {
  if (post.source === "dc") return post.authorId || null;
  return post.author || null;
}

// 작성자 본인 요청으로 그 작성자의 글을 모두 내리거나 되돌린다. 조회 응답은 boardSnapshot이 이 목록으로 거른다.
export function createHiddenAuthorRepository(client: Pick<RepositoryClient, "execute">) {
  return {
    // 이미 숨긴 작성자면 처음 숨긴 시각을 그대로 두고 false를 돌려준다.
    async hide(source: StoredPost["source"], authorKey: string, now: number): Promise<boolean> {
      const result = await client.execute({
        sql: "INSERT INTO hidden_authors(source, author_key, hidden_at) VALUES (?, ?, ?) ON CONFLICT(source, author_key) DO NOTHING",
        args: [source, authorKey, now],
      });
      return result.rowsAffected === 1;
    },
    async unhide(source: StoredPost["source"], authorKey: string): Promise<boolean> {
      const result = await client.execute({
        sql: "DELETE FROM hidden_authors WHERE source = ? AND author_key = ?",
        args: [source, authorKey],
      });
      return result.rowsAffected === 1;
    },
  };
}
