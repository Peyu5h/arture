import type { OpBatch } from "@arture/schema";
import { kit } from "./kit";
import { POSTS } from "./posts";
import { TALL } from "./tall";
import type { Template } from "./types";
import { WIDE } from "./wide";

export { SANS, SERIF } from "./kit";
export type { Format, Template } from "./types";

export const TEMPLATES: readonly Template[] = [...POSTS, ...TALL, ...WIDE];

export function getTemplate(slug: string) {
  return TEMPLATES.find((t) => t.slug === slug);
}

// the ops that draw a template onto an existing page of its size
export function templateBatch(t: Template, pageId: string): OpBatch {
  const k = kit(pageId);
  t.draw(k);
  return { label: `Template: ${t.title}`, ops: k.ops };
}
