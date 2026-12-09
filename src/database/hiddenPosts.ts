import type { RepositoryClient } from "./repositoryClient.ts";

// 작성자 요청으로 글을 목록에서 내리거나 되돌린다. 조회 응답은 boardSnapshot이 이 목록으로 거른다.
export function createHiddenPostRepository(client: Pick<RepositoryClient, "execute">) {
  return {
    // 이미 숨긴 글이면 처음 숨긴 시각을 그대로 두고 false를 돌려준다.
    async hide(postId: string, now: number): Promise<boolean> {
      const result = await client.execute({
        sql: "INSERT INTO hidden_posts(post_id, hidden_at) VALUES (?, ?) ON CONFLICT(post_id) DO NOTHING",
        args: [postId, now],
      });
      return result.rowsAffected === 1;
    },
    async unhide(postId: string): Promise<boolean> {
      const result = await client.execute({
        sql: "DELETE FROM hidden_posts WHERE post_id = ?",
        args: [postId],
      });
      return result.rowsAffected === 1;
    },
  };
}
