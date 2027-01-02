import { COLLECTIONS, type Collection, type Entry } from "@arture/assets";
import { cn } from "@arture/ui";
import { ArrowLeft } from "lucide-react";
import { type Lib, smallUrl } from "./library";
import { Tile } from "./tile";

const inOrder = (c: Collection, lib: Lib) =>
  c.covers.flatMap((id) => {
    const e = lib.byId.get(id);
    return e ? [e] : [];
  });
const SPOTS = [
  "left-[4%] top-[30%] w-[34%]",
  "right-[4%] top-[30%] w-[34%]",
  "left-[28%] top-[14%] w-[44%]",
];

// three of its pieces standing together; flat pictures lie side by side
function Cover({ of, lib }: { of: Collection; lib: Lib }) {
  const [front, left, right] = inOrder(of, lib);
  const flat = front?.use.startsWith("background");
  return (
    <span
      aria-hidden
      className="relative block aspect-5/3 w-full overflow-hidden rounded-[8px]"
      style={{ background: of.ground }}
    >
      {[left, right, front].map(
        (e, i) =>
          e && (
            // biome-ignore lint/performance/noImgElement: small static files, next/image adds nothing
            <img
              key={e.id}
              src={smallUrl(e)}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              style={flat ? { left: `${[33.33, 66.66, 0][i]}%` } : undefined}
              className={cn(
                "absolute transition-transform duration-(--duration-base) motion-safe:group-hover:scale-105",
                flat
                  ? "top-0 h-full w-[33.4%] object-cover"
                  : cn("aspect-square object-contain", SPOTS[i]),
              )}
            />
          ),
      )}
    </span>
  );
}

// the shelves as they open the panel
export function Collections({ lib, onOpen }: { lib: Lib; onOpen: (c: Collection) => void }) {
  const filled = COLLECTIONS.filter((c) => inOrder(c, lib).length);
  if (!filled.length) return null;
  return (
    <section aria-label="Collections" className="grid grid-cols-2 gap-x-2 gap-y-3 px-1 pb-5">
      {filled.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onOpen(c)}
          className="group rounded-[8px] text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
        >
          <Cover of={c} lib={lib} />
          <span className="block truncate px-0.5 pt-1.5 text-fg-muted text-xs transition-colors duration-(--duration-fast) group-hover:text-fg">
            {c.title}
          </span>
        </button>
      ))}
    </section>
  );
}

// everything on one shelf, its cover first
export function Shelf({
  of,
  lib,
  onBack,
  onPick,
}: {
  of: Collection;
  lib: Lib;
  onBack: () => void;
  onPick: (e: Entry) => void;
}) {
  const first = new Set(inOrder(of, lib));
  const list = [...first, ...lib.all.filter((e) => of.has(e) && !first.has(e))];
  return (
    <section aria-label={of.title}>
      <div className="sticky -top-2 z-1 -mx-2 -mt-2 mb-1 flex items-center gap-1 bg-surface px-2 py-1.5">
        <button
          type="button"
          aria-label="Back to all elements"
          onClick={onBack}
          className="grid size-7 pointer-coarse:size-10 place-items-center rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <ArrowLeft size={14} strokeWidth={1.5} />
        </button>
        <h3 className="font-medium text-xs">{of.title}</h3>
        <span className="ml-auto pr-2 text-fg-subtle text-xs tabular-nums">{list.length}</span>
      </div>
      <div className="grid grid-cols-3 gap-1 pb-3">
        {list.map((e) => (
          <Tile key={e.id} e={e} set={lib.sets.get(e.set)} big onPick={onPick} />
        ))}
      </div>
    </section>
  );
}
