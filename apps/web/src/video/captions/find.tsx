import { Button, cn, Input } from "@arture/ui";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import { iconBtn } from "@/editor/toolbar";
import type { Session } from "../session";
import { lineOf } from "./focus";
import { markFound, matches, unmark } from "./spoken";
import type { Run } from "./tools";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

export function Find({ session, run }: { session: Session; run: Run }) {
  const [find, setFind] = useState("");
  const [next, setNext] = useState("");
  const [at, setAt] = useState(-1);
  const found = matches(session, find);
  useEffect(() => markFound(found, find.length));
  useEffect(
    () => () => {
      unmark();
    },
    [],
  );

  const go = (by: number) => {
    if (!found.length) return;
    const i = at < 0 && by < 0 ? found.length - 1 : (at + by + found.length) % found.length;
    const { clip } = found[i]!;
    setAt(i);
    session.tl.select([clip.id]);
    session.player.seek(clip.start);
    lineOf(clip.id)?.closest("li")?.scrollIntoView({ block: "center" });
  };
  const where = at >= 0 && at < found.length ? `${at + 1} of ${found.length}` : found.length;
  return (
    <div className="space-y-1.5 border-border border-t p-2">
      <div className="flex items-center gap-0.5">
        <Input
          autoFocus
          aria-label="Find"
          placeholder="Find"
          value={find}
          onChange={(e) => {
            setFind(e.target.value);
            setAt(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") go(e.shiftKey ? -1 : 1);
          }}
          className="mr-1 h-7 text-[13px]"
        />
        <span role="status" className="shrink-0 px-1 text-fg-muted text-xs tabular-nums">
          {find ? where : ""}
        </span>
        <button
          type="button"
          aria-label="The one before"
          disabled={!found.length}
          onClick={() => go(-1)}
          className={cn(iconBtn, "size-7 shrink-0")}
        >
          <ChevronUp {...ic} />
        </button>
        <button
          type="button"
          aria-label="The next one"
          disabled={!found.length}
          onClick={() => go(1)}
          className={cn(iconBtn, "size-7 shrink-0")}
        >
          <ChevronDown {...ic} />
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        <Input
          aria-label="Replace with"
          placeholder="Replace with"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className="h-7 text-[13px]"
        />
        <Button
          disabled={!found.length}
          onClick={() =>
            run("Replace in captions", { op: "replace_in_captions", find, with: next })
          }
        >
          Replace all
        </Button>
      </div>
    </div>
  );
}
