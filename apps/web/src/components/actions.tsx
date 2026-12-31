import { Dialog, DialogContent, Kbd } from "@arture/ui";
import { useState } from "react";
import { keyLabel } from "@/editor/key-label";
import type { Command } from "@/lib/command";
import { CommandSearch } from "./command-search";

type Keys = readonly [title: string, rows: readonly (readonly [label: string, keys: string])[]];

// everything an editor can do, found by name, and the keys for it
export function Actions<C>({
  ctx,
  commands,
  groups,
  more = [],
  open,
  onOpenChange,
}: {
  ctx: C | null;
  commands: readonly Command<C>[];
  groups: readonly string[];
  // keys that belong to no command
  more?: readonly Keys[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [listing, setListing] = useState(false);
  const keys: Keys[] = groups.map((g) => [
    g,
    commands.flatMap((c) => (c.group === g && c.keys ? [[c.label, c.keys] as const] : [])),
  ]);
  return (
    <>
      <CommandSearch
        ctx={ctx}
        commands={commands}
        groups={groups}
        open={open}
        onOpenChange={onOpenChange}
        onKeys={() => setListing(true)}
      />
      <Dialog open={listing} onOpenChange={setListing}>
        <DialogContent title="Keyboard shortcuts" size="lg">
          <div className="-mx-1 max-h-[70dvh] overflow-y-auto px-1">
            <div className="columns-2 gap-8 max-sm:columns-1">
              {[...keys, ...more].map(
                ([title, rows]) =>
                  rows.length > 0 && <Part key={title} title={title} rows={rows} />,
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

const Part = ({ title, rows }: { title: string; rows: Keys[1] }) => (
  <section className="mb-4">
    <h3 className="mb-1 break-after-avoid text-fg-muted text-xs">{title}</h3>
    <dl>
      {rows.map(([label, keys]) => (
        <div key={label} className="flex h-7 break-inside-avoid items-center justify-between gap-4">
          <dt>{label}</dt>
          <dd>
            <Kbd>{keyLabel(keys)}</Kbd>
          </dd>
        </div>
      ))}
    </dl>
  </section>
);
