import { DialogContent, Input } from "@arture/ui";
import { FileText } from "lucide-react";
import { useState } from "react";
import { canHold, pathTo } from "@/lib/doc-tree";
import { localDocs } from "@/lib/local-docs";
import { ic } from "./use-editor";

const row =
  "flex h-9 w-full items-center gap-2 rounded-sm px-2 text-left text-sm hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring disabled:text-fg-disabled disabled:hover:bg-transparent";

export default function MovePage({ id, onDone }: { id: string; onDone: () => void }) {
  const [query, setQuery] = useState("");
  const docs = localDocs.list();
  const now = localDocs.get(id)?.parent;
  const places = docs.filter((d) => d.kind === "doc" && canHold(docs, d.id, id));
  const shown = places.filter((d) => d.title.toLowerCase().includes(query.trim().toLowerCase()));
  const move = (parent?: string) => {
    localDocs.move(id, parent);
    onDone();
  };
  return (
    <DialogContent title="Move to" description="The page is kept under the one you choose.">
      <Input
        aria-label="Search your documents"
        placeholder="Search your documents"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="doc-designs -mx-2 overflow-y-auto">
        {!query && (
          <li>
            <button type="button" disabled={!now} onClick={() => move()} className={row}>
              On its own
            </button>
          </li>
        )}
        {shown.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              disabled={d.id === now}
              onClick={() => move(d.id)}
              className={row}
            >
              <FileText {...ic} className="shrink-0 text-fg-muted" />
              <span className="truncate">{d.title}</span>
              <span className="ml-auto max-w-32 shrink-0 truncate text-fg-subtle text-xs">
                {pathTo(docs, d.id).at(-1)?.title}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="text-fg-muted">No document called that.</p>}
    </DialogContent>
  );
}
