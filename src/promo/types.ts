import type { Source } from "../shared/post.ts";
import type { EventMention } from "./events.ts";
import type { MailOrder } from "./mailOrder.ts";

export type PromoLink = { source: Source; author: string; title: string; url: string };

// 작가가 직접 올린 홍보 한 건이다. 양쪽 사이트에 같은 홍보를 올렸으면 links가 두 개다.
export type Promo = {
  id: string;
  title: string;
  publishedAt: string;
  links: PromoLink[];
  // 이 홍보를 붙일 창작 글의 작성자 키다. 글을 올린 사이트 밖의 같은 작가도 들어 있다.
  authorKeys: string[];
  // 썸네일을 만들지 못해도 홍보 자체는 보여 준다.
  imageUrl: string | null;
  event: EventMention | null;
  mailOrder: MailOrder | null;
};

// 창작 글의 작성자에서 홍보를 찾는 키다. 닉네임이 같아도 사이트가 다르면 다른 키다.
export function promoAuthorKey(source: Source, author: string): string {
  return `${source} ${author.normalize("NFKC").trim().toLowerCase()}`;
}
