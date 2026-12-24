import { Button, Dialog, DialogContent, Input } from "@arture/ui";
import { useState, useSyncExternalStore } from "react";
import { type LocalDoc, localDocs } from "@/lib/local-docs";

export function DesignPicker({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onPick: (d: LocalDoc) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Add a design"
        description="It stays up to date: change the design and the picture here follows."
        size="lg"
      >
        <Designs onPick={onPick} />
      </DialogContent>
    </Dialog>
  );
}

function Designs({ onPick }: { onPick: (d: LocalDoc) => void }) {
  const [query, setQuery] = useState("");
  const all = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const designs = all.filter((d) => !d.kind);
  const shown = designs.filter((d) => d.title.toLowerCase().includes(query.trim().toLowerCase()));
  if (!designs.length)
    return (
      <div className="flex flex-col items-center rounded-md border border-border border-dashed px-6 py-12 text-center">
        <p className="font-medium">No designs on this device yet</p>
        <p className="mt-1 text-fg-muted">Make one, then come back to place it here.</p>
        <Button asChild className="mt-4">
          <a href="/app" target="_blank" rel="noreferrer">
            Make a design
          </a>
        </Button>
      </div>
    );
  return (
    <>
      <Input
        aria-label="Search your designs"
        placeholder="Search your designs"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="-m-1 grid max-h-[50vh] grid-cols-2 gap-x-3 gap-y-4 overflow-y-auto p-1 sm:grid-cols-4">
        {shown.map((d) => {
          const thumb = localDocs.thumb(d.id);
          return (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => onPick(d)}
                className="group block w-full rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
              >
                <span className="relative block aspect-4/3 rounded-md border border-border bg-canvas group-hover:border-border-control">
                  <span className="absolute inset-3 flex items-center justify-center">
                    {thumb && (
                      // biome-ignore lint/performance/noImgElement: local data url thumbnail
                      <img src={thumb} alt="" className="max-h-full max-w-full" />
                    )}
                  </span>
                </span>
                <span className="mt-1.5 block truncate font-medium">{d.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className="text-fg-muted">No design called that.</p>}
    </>
  );
}
