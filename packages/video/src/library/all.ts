import { CALLOUTS, ENDS } from "./callouts";
import { kitOf } from "./kit";
import { LISTS, SOCIAL } from "./lists";
import { OPENERS, QUOTES } from "./openers";
import { THIRDS } from "./thirds";
import { TITLES as PLAIN, type Title } from "./titles";

export const TITLES: readonly Title[] = [
  ...PLAIN,
  ...THIRDS,
  ...OPENERS,
  ...QUOTES,
  ...LISTS,
  ...SOCIAL,
  ...CALLOUTS,
  ...ENDS,
];

// the sample words of a title, in the order its own are given
export const textsOf = (t: Title) => {
  const parts = t.parts(kitOf({ w: 1080, h: 1920, fps: 30 }));
  return [...new Set(parts.flatMap((p) => (p.kind === "text" ? [p.text] : [])))];
};
