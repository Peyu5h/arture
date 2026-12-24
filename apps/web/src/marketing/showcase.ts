import { getTemplate, type Template } from "@arture/templates";
import { cardOf } from "@/components/cards";

// the only templates the landing shows: global copy, latin type, no local places or currency.
// tests/marketing/showcase.test.ts checks each one and that the landing asks for nothing else
export const SHOWCASE = [
  "form-follows",
  "night-shift",
  "talk-title",
  "version-two",
  "podcast-episode",
  "quarterly-review",
  "records-fair",
  "metrics-slide",
  "quote-card",
  "weekend-sale",
  "flash-sale",
  "newsletter-header",
  "birthday-invite",
  "study-timetable-thumbnail",
] as const;
export type Showcase = (typeof SHOWCASE)[number];

export function shown(slug: Showcase): Template {
  return getTemplate(slug)!;
}
// for the pages: called on the server, so no template is sent to the browser
export const showcase = (slug: Showcase) => cardOf(shown(slug));
