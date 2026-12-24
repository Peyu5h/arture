import type { SlideWish } from "./slide-request";

type Ask = { page: string; what: SlideWish["what"] };
const listeners = new Set<(a: Ask) => void>();

// wishes for one slide that come from a menu; the panel hears them, wherever it is
export const slideWork = {
  ask(a: Ask) {
    for (const l of listeners) l(a);
  },
  on(l: (a: Ask) => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};
