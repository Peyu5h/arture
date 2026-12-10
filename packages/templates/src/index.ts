import type { OpBatch } from "@arture/schema";
import { BOLD } from "./bold";
import { kit } from "./kit";
import { POSTS } from "./posts";
import { QUIET } from "./quiet";
import { TALL } from "./tall";
import type { Template } from "./types";
import { WIDE } from "./wide";

export { FONTS, SANS, SERIF } from "./kit";
export type { Format, Template } from "./types";

const ALL = [...POSTS, ...TALL, ...WIDE, ...BOLD, ...QUIET];
// mixed so neighbours in a rail never share a look
const ORDER = [
  "night-shift",
  "open-studio",
  "version-two",
  "slow-mornings",
  "type-workshop",
  "talk-title",
  "festival-of-sweets",
  "quote-card",
  "weekend-sale",
  "form-follows",
  "podcast-episode",
  "metrics-slide",
  "lisbon-launch",
  "flash-sale",
  "new-season-drop",
  "event-agenda",
  "summer-menu",
  "quarterly-review",
  "hiring-banner",
  "newsletter-header",
];
export const TEMPLATES: readonly Template[] = ORDER.map(
  (slug) => ALL.find((t) => t.slug === slug)!,
);

export function getTemplate(slug: string) {
  return TEMPLATES.find((t) => t.slug === slug);
}

// the ops that draw a template onto an existing page of its size
export function templateBatch(t: Template, pageId: string): OpBatch {
  const k = kit(pageId);
  t.draw(k);
  return { label: `Template: ${t.title}`, ops: k.ops };
}
