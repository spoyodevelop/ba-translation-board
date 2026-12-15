import type { Row } from "@libsql/client";
import type { RepositoryClient } from "./repositoryClient.ts";
import { hiddenAuthorKey } from "./hiddenAuthors.ts";
import type { ListedPost, Source } from "../shared/post.ts";
import type { PromoFacts } from "../promo/readPromo.ts";

export type PromoImage =
  // 아직 올리지 않았거나 목록에서 빠져 지운 상태다.
  | { status: "pending"; attempts: number }
  | { status: "uploading" }
  | { status: "stored"; url: string }
  // 본문에 이미지가 없는 글이다.
  | { status: "missing" };

export type StoredPromo = ListedPost &
  PromoFacts & {
    expiresAt: number;
    image: PromoImage;
    // 작성자 요청으로 글이나 작성자가 숨겨졌다.
    hidden: boolean;
  };
export type NewPromo = Omit<StoredPromo, "image" | "hidden"> & { hasImage: boolean };

function imageFromRow(row: Row): PromoImage {
  const status = row.image_status as PromoImage["status"];
  if (status === "stored") return { status, url: String(row.image_url) };
  if (status === "missing" || status === "uploading") return { status };
  return { status, attempts: Number(row.image_attempts) };
}

function promoFromRow(row: Row): Omit<StoredPromo, "hidden"> {
  return {
    id: String(row.post_id),
    source: row.source as Source,
    sourceId: String(row.source_id),
    title: String(row.title),
    url: String(row.url),
    author: String(row.author),
    authorId: row.author_id as string | null,
    publishedAt: new Date(Number(row.published_at)).toISOString(),
    duplicateGroupId: null,
    expiresAt: Number(row.expires_at),
    event: row.event_id
      ? { eventId: String(row.event_id), booth: row.event_booth as string | null }
      : null,
    mailOrder: row.order_form_url
      ? { formUrl: String(row.order_form_url), deadline: row.order_deadline as string | null }
      : null,
    image: imageFromRow(row),
  };
}

const placeholders = (values: unknown[]) => values.map(() => "?").join(", ");

export function createPromoRepository(client: RepositoryClient) {
  return {
    async list(): Promise<StoredPromo[]> {
      const [promos, posts, authors] = await client.batch(
        [
          "SELECT * FROM promos ORDER BY published_at DESC, post_id DESC",
          "SELECT post_id FROM hidden_posts",
          "SELECT source, author_key FROM hidden_authors",
        ],
        "read",
      );
      const hiddenIds = new Set(posts.rows.map((row) => String(row.post_id)));
      const hiddenAuthors = new Set(authors.rows.map((row) => `${row.source} ${row.author_key}`));
      return promos.rows.map(promoFromRow).map((promo) => ({
        ...promo,
        hidden:
          hiddenIds.has(promo.id) ||
          hiddenAuthors.has(`${promo.source} ${hiddenAuthorKey(promo)}`),
      }));
    },
    async get(id: string): Promise<Omit<StoredPromo, "hidden"> | null> {
      const result = await client.execute({
        sql: "SELECT * FROM promos WHERE post_id = ?",
        args: [id],
      });
      return result.rows[0] ? promoFromRow(result.rows[0]) : null;
    },
    async findStoredIds(ids: string[]): Promise<Set<string>> {
      if (ids.length === 0) return new Set();
      const result = await client.execute({
        sql: `SELECT post_id FROM promos WHERE post_id IN (${placeholders(ids)})`,
        args: ids,
      });
      return new Set(result.rows.map((row) => String(row.post_id)));
    },
    async add(promo: NewPromo): Promise<void> {
      await client.execute({
        sql: `INSERT INTO promos(post_id, source, source_id, title, url, author, author_id, published_at,
            expires_at, event_id, event_booth, order_form_url, order_deadline, image_status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(post_id) DO NOTHING`,
        args: [
          promo.id,
          promo.source,
          promo.sourceId,
          promo.title,
          promo.url,
          promo.author,
          promo.authorId,
          Date.parse(promo.publishedAt),
          promo.expiresAt,
          promo.event?.eventId ?? null,
          promo.event?.booth ?? null,
          promo.mailOrder?.formUrl ?? null,
          promo.mailOrder?.deadline ?? null,
          promo.hasImage ? "pending" : "missing",
        ],
      });
    },
    // 받기 전에 세어, 받을 수 없거나 읽다가 죽는 이미지를 끝없이 다시 요청하지 않는다.
    async countImageAttempt(id: string): Promise<void> {
      await client.execute({
        sql: "UPDATE promos SET image_attempts = image_attempts + 1 WHERE post_id = ?",
        args: [id],
      });
    },
    // 원본을 받는 데는 성공했으므로 횟수를 되돌린다. Blob 장애로 올리지 못한 글은 나을 때까지 다시 시도한다.
    async markImageUploading(id: string): Promise<void> {
      await client.execute({
        sql: "UPDATE promos SET image_status = 'uploading', image_attempts = 0 WHERE post_id = ?",
        args: [id],
      });
    },
    async markImageStored(id: string, url: string): Promise<void> {
      await client.execute({
        sql: "UPDATE promos SET image_status = 'stored', image_url = ? WHERE post_id = ?",
        args: [url, id],
      });
    },
    // 이미지를 지운 뒤에만 부른다. 다시 보여 줄 글이 되면 새로 받을 수 있게 처음 상태로 돌린다.
    async markImagesRemoved(ids: string[]): Promise<void> {
      if (ids.length === 0) return;
      await client.execute({
        sql: `UPDATE promos SET image_status = 'pending', image_url = NULL
          WHERE post_id IN (${placeholders(ids)})`,
        args: ids,
      });
    },
    // 이미지가 남은 행은 지우지 않는다. 행을 먼저 지우면 Blob에 남은 파일을 찾을 수 없다.
    async deleteExpired(now: number): Promise<number> {
      const result = await client.execute({
        sql: "DELETE FROM promos WHERE expires_at <= ? AND image_status NOT IN ('uploading', 'stored')",
        args: [now],
      });
      return result.rowsAffected;
    },
  };
}
