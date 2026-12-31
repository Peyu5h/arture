import { Button, cn, toast } from "@arture/ui";
import { Pencil } from "lucide-react";
import { useState } from "react";
import type * as Y from "yjs";
import { ago } from "@/lib/ago";
import { type Version, versions } from "@/lib/versions";
import { useVersions } from "./use-versions";

const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long" });

function dayOf(at: number) {
  const day = (t: number) => new Date(t).toDateString();
  if (day(at) === day(Date.now())) return "Today";
  return day(at) === day(Date.now() - 86_400_000) ? "Yesterday" : date.format(at);
}
function days(list: readonly Version[]) {
  const out = new Map<string, Version[]>();
  for (const v of list) out.set(dayOf(v.at), [...(out.get(dayOf(v.at)) ?? []), v]);
  return [...out];
}

// how a file was before, and the way back to it
export default function HistoryPanel({
  id,
  ydoc,
  onRestore,
}: {
  id: string;
  ydoc: Y.Doc;
  // one step to undo
  onRestore: (was: Y.Doc) => void;
}) {
  const { list, save, open } = useVersions(id, ydoc);
  const [naming, setNaming] = useState<number | null>(null);

  const keepNow = async () => {
    await save("Saved by hand");
    const [last] = await versions.list(id);
    setNaming(last?.at ?? null);
  };
  const restore = async (v: Version) => {
    const was = await open(v);
    if (!was) return void toast.error("This version could not be read.");
    // what is there now stays within reach too
    await save();
    onRestore(was);
    toast(`Back to ${v.name || `${dayOf(v.at)}, ${time.format(v.at)}`}. Undo takes you forward.`);
  };
  return (
    <>
      <div className="p-3">
        <Button className="w-full" onClick={() => void keepNow()}>
          Save this version
        </Button>
      </div>
      {list &&
        days(list).map(([day, some]) => (
          <section key={day} aria-label={day} className="px-1.5 pb-3">
            <h3 className="px-1.5 pb-1 text-fg-subtle text-xs">{day}</h3>
            {some.map((v) => (
              <Row
                key={v.at}
                version={v}
                naming={naming === v.at}
                onNaming={(on) => setNaming(on ? v.at : null)}
                onRestore={() => void restore(v)}
              />
            ))}
          </section>
        ))}
      {list && !list.length && (
        <p className="px-3 text-fg-subtle text-xs">
          Versions of this file show here as you work. They stay on this device.
        </p>
      )}
    </>
  );
}

function Row({
  version: v,
  naming,
  onNaming,
  onRestore,
}: {
  version: Version;
  naming: boolean;
  onNaming: (on: boolean) => void;
  onRestore: () => void;
}) {
  const clock = time.format(v.at);
  const what = v.name || clock;
  const done = (name: string) => {
    onNaming(false);
    if (name !== (v.name ?? "")) void versions.note(v, { name });
  };
  return (
    <div className="group flex items-center gap-2.5 rounded-sm p-1.5 hover:bg-surface-hover">
      <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-sm border border-border bg-bg-subtle">
        {v.thumb && (
          // biome-ignore lint/performance/noImgElement: a small data url, nothing to load
          <img src={v.thumb} alt="" className="size-full object-cover object-top" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        {naming ? (
          <input
            // biome-ignore lint/a11y/noAutofocus: opened by the person to type in
            autoFocus
            aria-label="Name of this version"
            defaultValue={v.name}
            maxLength={60}
            onFocus={(e) => e.target.select()}
            onBlur={(e) => done(e.target.value.trim())}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") onNaming(false);
            }}
            className="h-6 w-full rounded-xs border border-border-control bg-bg px-1.5 text-sm outline-none focus:border-ring"
          />
        ) : (
          <p className="truncate">{what}</p>
        )}
        <p className="truncate text-fg-subtle text-xs">{v.name ? clock : ago(v.at)}</p>
      </div>
      {!naming && (
        <div
          className={cn(
            "flex shrink-0 opacity-0 focus-within:opacity-100 group-hover:opacity-100",
            "[@media(hover:none)]:opacity-100",
          )}
        >
          <button
            type="button"
            aria-label={`Name ${what}`}
            onClick={() => onNaming(true)}
            className="grid size-7 place-items-center rounded-sm text-fg-muted hover:bg-surface-active hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Pencil size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          </button>
          <button
            type="button"
            aria-label={`Restore ${what}`}
            onClick={onRestore}
            className="h-7 rounded-sm px-2 text-fg-muted text-xs hover:bg-surface-active hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
          >
            Restore
          </button>
        </div>
      )}
    </div>
  );
}
