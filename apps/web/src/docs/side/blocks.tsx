import { useState } from "react";
import { SearchField } from "@/components/frame/search-field";
import { type Block, findBlocks } from "../edit/block-list";

// everything a page can be made of
export function BlocksPanel({ onPick }: { onPick: (b: Block) => void }) {
  const [q, setQ] = useState("");
  const found = findBlocks(q);
  const group = (title: string, items: readonly Block[]) =>
    items.length > 0 && (
      <section className="px-1.5 pb-3">
        <h3 className="px-1.5 pb-1 text-fg-subtle text-xs">{title}</h3>
        {items.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => onPick(b)}
            className="flex h-8 w-full items-center gap-2.5 rounded-sm px-1.5 text-left hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active"
          >
            <b.Icon
              size={15}
              strokeWidth={1.5}
              absoluteStrokeWidth
              aria-hidden
              className="text-fg-muted"
            />
            <span className="flex-1">{b.label}</span>
            {b.hint && <span className="font-mono text-fg-subtle text-xs">{b.hint}</span>}
          </button>
        ))}
      </section>
    );
  return (
    <>
      <SearchField label="Search blocks" value={q} onChange={setQ} />
      {group(
        "Text",
        found.filter((b) => b.text),
      )}
      {group(
        "More",
        found.filter((b) => !b.text),
      )}
      {!found.length && <p className="px-3 text-fg-subtle text-xs">No such block.</p>}
    </>
  );
}
