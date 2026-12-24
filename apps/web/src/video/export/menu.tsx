import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
  toast,
} from "@arture/ui";
import { clock } from "@arture/video";
import { type Codecs, exportSize, pickCodecs, videoBitrate } from "@arture/video/export";
import { Download } from "lucide-react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { download, safeName } from "@/editor/export/files";
import { localDocs } from "@/lib/local-docs";
import type { Session } from "../session";
import { useSession } from "../use-session";
import { runExport } from "./run";

const SIZES = [
  { value: "720", label: "720p" },
  { value: "1080", label: "1080p" },
];
const KEY = "arture:video-export";
const NAMES: Record<string, string> = {
  avc: "H.264",
  vp9: "VP9",
  av1: "AV1",
  aac: "AAC",
  opus: "Opus",
};

type State =
  | { at: "idle" }
  | { at: "busy"; part: number; since: number }
  | { at: "failed"; error: string };

export function ExportMenu({
  session,
  open,
  onOpenChange,
}: {
  session: Session;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [short, setShort] = useState(() => localStorage.getItem(KEY) ?? "1080");
  const [state, setState] = useState<State>({ at: "idle" });
  const [codecs, setCodecs] = useState<Codecs | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  useSession(session);
  const { project, end } = session.tl.store;
  const size = exportSize(project, Number(short));
  const { w, h } = size;
  const seconds = end / project.fps;

  // asked each time the size changes, since a browser may manage 720p and not 1080p
  useEffect(() => {
    if (!open) return;
    let live = true;
    void pickCodecs({ w, h }, project.fps).then((c) => live && setCodecs(c));
    return () => {
      live = false;
    };
  }, [open, w, h, project.fps]);
  useEffect(() => () => cancel.current?.(), []);
  const busy = state.at === "busy";
  useEffect(() => {
    if (!busy) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [busy]);

  const go = async () => {
    session.player.pause();
    const since = performance.now();
    setState({ at: "busy", part: 0, since });
    const job = runExport(session.tl.store.cut(), size, (part) =>
      setState({ at: "busy", part, since }),
    );
    cancel.current = job.cancel;
    const r = await job.result;
    cancel.current = null;
    if (!r.ok) return setState(r.cancelled ? { at: "idle" } : { at: "failed", error: r.error });
    const name = `${safeName(localDocs.get(session.id)?.title ?? "video")}.mp4`;
    await download([{ name, blob: r.file }], name);
    setState({ at: "idle" });
    onOpenChange(false);
    toast(`Exported ${name}`, {
      description: `${(r.file.size / 1024 / 1024).toFixed(1)} MB saved to your downloads`,
    });
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <ExportButton>
          {state.at === "busy" ? `${Math.round(state.part * 100)}%` : "Export"}
        </ExportButton>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3 p-3" aria-label="Export">
        {state.at === "busy" ? (
          <Progress state={state} onCancel={() => cancel.current?.()} />
        ) : codecs && !codecs.video ? (
          <p role="alert" className="text-xs">
            This browser cannot encode video. Open the project in a current Chrome or Edge to export
            it.
          </p>
        ) : (
          <>
            <div>
              <p className="mb-1.5 font-medium text-fg-muted text-xs">Size</p>
              <SegmentedControl
                label="Size"
                items={SIZES}
                value={short}
                onChange={(v) => {
                  setShort(v);
                  localStorage.setItem(KEY, v);
                }}
                className="w-full [&>*]:flex-1"
              />
              <p className="mt-1.5 text-[11px] text-fg-subtle tabular-nums">
                {w} × {h}, {project.fps} fps, {clock(seconds)}, up to{" "}
                {Math.max(
                  1,
                  Math.round(((videoBitrate(size, project.fps) + 192_000) * seconds) / 8e6),
                )}{" "}
                MB
              </p>
            </div>
            <Notes codecs={codecs} />
            {state.at === "failed" && (
              <p role="alert" className="text-danger-text text-xs">
                {state.error}
              </p>
            )}
            <Button
              variant="primary"
              className="w-full"
              disabled={!codecs}
              onClick={() => void go()}
            >
              <Download strokeWidth={1.5} aria-hidden />
              {state.at === "failed" ? "Try again" : "Export MP4"}
            </Button>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function ExportButton({ children = "Export", ...props }: ComponentProps<typeof Button>) {
  return (
    <Button variant="primary" data-anim="export" className="anim ml-1 tabular-nums" {...props}>
      <Download strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
      {children}
    </Button>
  );
}

// only says something when the file would not be the usual H.264 and AAC
function Notes({ codecs }: { codecs: Codecs | null }) {
  if (!codecs?.video) return null;
  const { video, audio } = codecs;
  const odd = [
    video !== "avc" && `${NAMES[video]} picture`,
    audio && audio !== "aac" && `${NAMES[audio]} sound`,
  ].filter(Boolean);
  if (!audio)
    return (
      <p className="text-[11px] text-fg-muted">
        This browser cannot encode sound, so the file will be silent.
      </p>
    );
  if (!odd.length) return null;
  return (
    <p className="text-[11px] text-fg-muted">
      This browser will write {odd.join(" and ")}. Some players, like QuickTime, may not open it.
      Chrome on Windows or Mac writes H.264 and AAC, which play everywhere.
    </p>
  );
}

function Progress({
  state,
  onCancel,
}: {
  state: Extract<State, { at: "busy" }>;
  onCancel: () => void;
}) {
  const spent = (performance.now() - state.since) / 1000;
  // the first moments say little about how long the rest will take
  const left = spent > 2 && state.part > 0.03 ? (spent / state.part) * (1 - state.part) : null;
  const percent = Math.round(state.part * 100);
  return (
    <div className="space-y-3">
      <div className="flex justify-between text-xs">
        <span>Exporting</span>
        <span className="text-fg-muted tabular-nums">
          {left === null ? "" : `${clock(left)} left, `}
          {percent}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Export"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1 overflow-hidden rounded-full bg-surface-active"
      >
        <div className="h-full bg-accent" style={{ width: `${state.part * 100}%` }} />
      </div>
      <p className="text-[11px] text-fg-subtle">Keep this tab open until it is done.</p>
      <Button className="w-full" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}
