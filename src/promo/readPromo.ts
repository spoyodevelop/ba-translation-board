import { parse } from "node-html-parser";
import { findBoothInBody, findEventMention } from "./events.ts";
import type { EventMention } from "./events.ts";
import { findMailOrder } from "./mailOrder.ts";
import type { MailOrder } from "./mailOrder.ts";

export type PromoFacts = { event: EventMention | null; mailOrder: MailOrder | null };

export function readPromoFacts(post: { title: string; publishedAt: string }, html: string): PromoFacts {
  const { title, publishedAt } = post;
  const text = parse(html).structuredText.replace(/\s+/g, " ");
  return {
    event: findEventMention(title, publishedAt) ?? findBoothInBody(text, publishedAt),
    mailOrder: findMailOrder({ html, text, publishedAt }),
  };
}
