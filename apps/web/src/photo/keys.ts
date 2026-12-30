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
      // the first that can be done now, as some share their keys
      const c = COMMANDS.find((k) => k.keys && matches(e, k.keys) && can(s, k));
      if (!c) return;
      // a button that was reached by keyboard is pressed by enter
      const pressed = c.keys === "Enter" && e.target instanceof HTMLButtonElement;
      if (pressed) return;
      e.preventDefault();
      c.run(s);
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
