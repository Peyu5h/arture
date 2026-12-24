import type { SlideWish } from "./slide-request";

type Ask = { page: string; what: SlideWish["what"] };
type Hear = (a: Ask) => void;
const listeners = new Set<Hear>();
let last: Ask | undefined;

// a wish for one slide that comes from a menu. the panel hears it; when it is not there yet, the
// newest one waits for it
export const slideWork = {
  ask(a: Ask) {
    if (!listeners.size) last = a;
    for (const l of listeners) l(a);
  },
  on(l: Hear) {
    listeners.add(l);
    if (last) l(last);
    last = undefined;
    return () => {
      listeners.delete(l);
    };
  },
};
