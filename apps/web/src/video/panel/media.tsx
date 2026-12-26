import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  cn,
  SegmentedControl,
  toast,
} from "@arture/ui";
import { type Asset, clock } from "@arture/video";
import { FileWarning, Import, Plus, Trash2 } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { lengthOf, place } from "../add-media";
import type { Session } from "../session";
import { useSession } from "../use-session";
import { draggable } from "./carry";

const StockPanel = lazy(() => import("./stock").then((m) => ({ default: m.StockPanel })));
const TABS = [
  { value: "yours", label: "Yours" },
  { value: "videos", label: "Videos" },
  { value: "photos", label: "Photos" },
] as const;

export function MediaPanel({ session, onImport }: { session: Session; onImport: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("yours");
  return (
    <>
      <div className="shrink-0 px-3 pb-3">
        <SegmentedControl
          label="Where from"
          items={TABS}
          value={tab}
          onChange={setTab}
          className="w-full [&>*]:flex-1"
        />
      </div>
      {tab === "yours" ? (
        <Yours session={session} onImport={onImport} />
      ) : (
        <Suspense>
          <StockPanel key={tab} session={session} kind={tab} />
        </Suspense>
      )}
    </>
  );
}

function Yours({ session, onImport }: { session: Session; onImport: () => void }) {
  useSession(session);
  const assets = session.tl.store.assets();
  const reading = [...session.importing];
  return (
    <>
      <div className="shrink-0 border-border border-b px-3 pb-3">
        <Button className="w-full" onClick={onImport}>
          <Import strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          Import media
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
        {!assets.length && !reading.length ? (
          <div className="px-2 py-10 text-center text-xs">
            <p className="font-medium text-fg">Nothing imported yet</p>
            <p className="mt-1 text-fg-muted">
              Drop videos, photos or music anywhere in the editor.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-2 gap-y-3">
            {reading.map((name) => (
              <li key={name} aria-busy>
                <div className="aspect-video animate-pulse rounded-sm bg-surface-hover" />
                <p className="mt-1 truncate text-[11px] text-fg-subtle">{name}</p>
              </li>
            ))}
            {assets.map((a) => (
              <Tile key={a.id} asset={a} session={session} onImport={onImport} />
            ))}
          </ul>
        )}
        <Credits assets={assets} />
      </div>
    </>
  );
}

// who made what came from a stock library, ready to go under a video
function Credits({ assets }: { assets: Asset[] }) {
  const lines = assets.flatMap(({ kind, credit: c }) =>
    c ? `${kind === "video" ? "Video" : "Photo"} by ${c.name} on ${c.from}: ${c.url}` : [],
  );
  if (!lines.length) return null;
  return (
    <Button
      className="mt-4 w-full"
      onClick={() =>
        navigator.clipboard.writeText([...new Set(lines)].join("\n")).then(
          () => toast("Credits copied"),
          () => toast("The credits could not be copied"),
        )
      }
    >
      Copy credits
    </Button>
  );
}

function Tile({
  asset: a,
  session,
  onImport,
}: {
  asset: Asset;
  session: Session;
  onImport: () => void;
}) {
  const missing = session.missing.has(a.id);
  const uses = [...session.tl.store.allClips()].filter((c) => "asset" in c && c.asset === a.id);
  return (
    <li>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <button
            type="button"
            aria-label={missing ? `Find ${a.name}` : `Add ${a.name} to the timeline`}
            {...(!missing &&
              draggable(() => ({
                kind: a.kind === "audio" ? "audio" : "visual",
                dur: lengthOf(a, session.tl.store.project.fps),
                drop: (to) => place(session, [a], to),
              })))}
            onClick={() => (missing ? onImport() : place(session, [a]))}
            className="group relative block aspect-video w-full overflow-hidden rounded-sm bg-surface-active outline-none ring-inset focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1"
          >
            {missing ? (
              <span className="grid size-full place-items-center gap-1 text-[11px] text-fg-muted">
                <span className="flex items-center gap-1">
                  <FileWarning size={13} strokeWidth={1.5} aria-hidden />
                  Not on this device
                </span>
              </span>
            ) : (
              <Picture asset={a} session={session} />
            )}
            {a.kind !== "image" && (
              <span className="absolute right-1 bottom-1 rounded-[3px] bg-black/60 px-1 text-[10px] text-white leading-4 tabular-nums">
                {clock(a.seconds)}
              </span>
            )}
            {!missing && (
              <span
                aria-hidden
                className="absolute top-1 right-1 grid size-5 place-items-center rounded-[4px] bg-accent text-accent-fg opacity-0 transition-opacity duration-(--duration-fast) group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <Plus size={13} strokeWidth={1.75} />
              </span>
            )}
          </button>
        </ContextMenuTrigger>
        <ContextMenuContent aria-label={a.name}>
          <ContextMenuItem disabled={missing} onSelect={() => place(session, [a])}>
            <Plus strokeWidth={1.5} />
            Add at playhead
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem
            variant="danger"
            onSelect={() => session.apply("Remove media", [{ op: "delete_asset", id: a.id }])}
          >
            <Trash2 strokeWidth={1.5} />
            {uses.length
              ? `Remove, with ${uses.length} ${uses.length === 1 ? "clip" : "clips"}`
              : "Remove from project"}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <p
        title={a.credit ? `${a.name}, by ${a.credit.name} on ${a.credit.from}` : a.name}
        className={cn("mt-1 truncate text-[11px]", uses.length ? "text-fg" : "text-fg-muted")}
      >
        {a.name}
      </p>
    </li>
  );
}

const W = 264;
const H = 148;

// one frame a little way in, since many videos open on black; a waveform for sound
function Picture({ asset: a, session }: { asset: Asset; session: Session }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = () => {
      const canvas = ref.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, W, H);
      if (a.kind === "audio") {
        ctx.fillStyle = getComputedStyle(canvas).color;
        const bars = 40;
        const step = Math.min(a.seconds, 60) / bars;
        for (let i = 0; i < bars; i++) {
          const v = session.peaks.max(a.id, i * step, i * step + Math.min(step, 0.4)) ?? 0;
          const h = Math.max(2, v * H * 0.6);
          ctx.fillRect(16 + (i * (W - 32)) / bars, (H - h) / 2, 3, h);
        }
        return;
      }
      const pic =
        a.kind === "image"
          ? session.thumbs.image(a.id)
          : session.thumbs.video(a.id, Math.min(a.seconds * 0.1, 4), 0.5);
      if (!pic) return;
      const k = Math.max(W / pic.width, H / pic.height);
      const w = pic.width * k;
      const h = pic.height * k;
      ctx.drawImage(pic, (W - w) / 2, (H - h) / 2, w, h);
    };
    draw();
    const source = a.kind === "audio" ? session.peaks : session.thumbs;
    return source.onReady(draw);
  }, [a, session]);
  return <canvas ref={ref} width={W} height={H} aria-hidden className="size-full text-fg-muted" />;
}
