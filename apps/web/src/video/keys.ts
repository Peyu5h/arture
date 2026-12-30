import { matches, taken } from "@/lib/keys";
import { addFiles } from "./add-media";
import { paste } from "./clipboard";
import { COMMANDS, type Ctx } from "./commands";

export function bindKeys(ctx: () => Ctx | null) {
  const ac = new AbortController();
  window.addEventListener(
    "keydown",
    (e) => {
      const c = ctx();
      if (!c || taken(e.target, e.code) || e.defaultPrevented) return;
      if (e.key === "Escape") return c.session.tl.select([]);
      // a button reached by keyboard keeps its own space; one that was clicked does not
      if (e.code === "Space" && e.target instanceof HTMLButtonElement)
        if (e.target.matches(":focus-visible")) return;
      const cmd = COMMANDS.find((k) => k.keys && matches(e, k.keys));
      // the browser's own paste event follows, which may carry files
      if (!cmd || cmd.id === "paste") return;
      // space and the arrows would also press the focused button or scroll
      e.preventDefault();
      if (cmd.when?.(c) ?? true) cmd.run(c);
    },
    { signal: ac.signal },
  );
  window.addEventListener(
    "paste",
    (e) => {
      const c = ctx();
      if (!c || taken(e.target)) return;
      const files = [...(e.clipboardData?.files ?? [])];
      if (files.length) void addFiles(c.session, files, "timeline");
      else paste(c);
    },
    { signal: ac.signal },
  );
  return () => ac.abort();
}
