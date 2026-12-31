import { cn } from "@arture/ui";
import { useEffect, useState } from "react";
import { contentsOf, type Entry } from "../contents";
import type { PdfSession } from "../session";
import { showPage } from "../view";

export function ContentsPanel({ s }: { s: PdfSession }) {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const of = s.pages.map((p) => p.id).join();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `of` says which pages there are
  useEffect(() => {
    let off = false;
    contentsOf(s).then(
      (all) => !off && setEntries(all),
      () => !off && setEntries([]),
    );
    return () => {
      off = true;
    };
  }, [s, of]);
  if (!entries) return null;
  if (!entries.length)
    return <p className="p-3 text-fg-subtle text-xs">This file has no table of contents.</p>;
  const at = s.pages.map((p) => p.id);
  const here = at.indexOf(s.page?.id ?? "");
  const now = entries.findLastIndex((e) => at.indexOf(e.page) <= here);
  return (
    <ol className="p-1.5">
      {entries.map((e, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: two parts can have the same name
        <li key={i}>
          <button
            type="button"
            aria-current={i === now}
            onClick={() => s.vp && showPage(s.vp, e.page)}
            className={cn(
              "flex min-h-7 w-full items-baseline gap-3 rounded-sm px-1.5 py-1 text-left text-fg-muted text-xs hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
              i === now && "bg-surface-active text-fg",
            )}
            style={{ paddingLeft: 6 + e.level * 14 }}
          >
            <span className="min-w-0 flex-1 break-words">{e.title}</span>
            <span className="text-fg-subtle tabular-nums">{at.indexOf(e.page) + 1}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
