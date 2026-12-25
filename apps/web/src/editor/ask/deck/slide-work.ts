import { LayoutTemplate, type LucideIcon, PenLine, RefreshCw } from "lucide-react";
import type { SlideWish } from "./slide-request";

// what can be done to a slide of a deck arture made
export const MAKE: { what: SlideWish["what"]; label: string; Icon: LucideIcon }[] = [
  { what: "redo", label: "Redo slide", Icon: RefreshCw },
  { what: "layout", label: "Another layout", Icon: LayoutTemplate },
  { what: "rewrite", label: "Rewrite slide…", Icon: PenLine },
];

type Ask = { page: string; what: SlideWish["what"] };
type Hear = (a: Ask) => void;
const hears = new Set<Hear>();
const sees = new Set<() => void>();
let last: Ask | undefined;
const join = <T>(all: Set<T>, l: T) => {
  all.add(l);
  return () => {
    all.delete(l);
  };
};

// a wish for one slide that comes from a menu. the conversation hears it; when it is not there
// yet, the newest one waits for it
export const slideWork = {
  ask(a: Ask) {
    if (!hears.size) last = a;
    for (const l of hears) l(a);
    for (const l of sees) l();
  },
  on(l: Hear) {
    const off = join(hears, l);
    if (last) l(last);
    last = undefined;
    return off;
  },
  // for whoever opens the panel
  seen: (l: () => void) => join(sees, l),
};
