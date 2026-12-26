import { CALLOUTS, ENDS } from "./callouts";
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
