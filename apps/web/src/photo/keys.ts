import { matches, taken } from "@/lib/keys";
import { COMMANDS, can } from "./commands";
import type { Session } from "./session";

export function bindKeys(s: Session) {
  const ac = new AbortController();
  const { signal } = ac;
  addEventListener(
    "keydown",
    (e) => {
      if (e.defaultPrevented || taken(e.target, e.code)) return;
      const c = COMMANDS.find((k) => k.keys && matches(e, k.keys));
      if (!c) return;
      e.preventDefault();
      if (can(s, c)) c.run(s);
    },
    { signal },
  );
  addEventListener(
    "paste",
    (e) => {
      const files = [...(e.clipboardData?.files ?? [])];
      if (!files.length || taken(e.target)) return;
      e.preventDefault();
      void s.open(files);
    },
    { signal },
  );
  return () => ac.abort();
}
