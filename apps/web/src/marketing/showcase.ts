import { getTemplate, type Template } from "@arture/templates";
import { cardOf } from "@/components/cards";

// the only templates the landing shows: global copy, latin type, no local places or currency.
// tests/marketing/showcase.test.ts checks each one and that the landing asks for nothing else
export const SHOWCASE = [
  "shoe-launch",
  "echo-lake",
  "pitch-deck",
  "late-night-jazz",
  "magazine-cover",
  "slow-tide",
  "building-less",
  "volcano-lesson",
  "dinosaur-party",
  "edge-case",
  "garden-wedding",
  "bicycle-history",
  "beach-bonfire",
  "night-shift",
  "running-shoe-sale",
  "investor-deck",
  "pulse",
  "coffee-carousel",
] as const;
export type Showcase = (typeof SHOWCASE)[number];

export function shown(slug: Showcase): Template {
  return getTemplate(slug)!;
}
// for the pages: called on the server, so no template is sent to the browser
export const showcase = (slug: Showcase) => cardOf(shown(slug));
