import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
  toast,
} from "@arture/ui";
import { type Cut, clock } from "@arture/video";
import {
  AUDIO_BITRATE,
  type Codecs,
  exportSize,
  pickCodecs,
  pictureOf,
  videoBitrate,
} from "@arture/video/export";
import { Download } from "lucide-react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { download, safeName } from "@/editor/export/files";
import { localDocs } from "@/lib/local-docs";
import { media } from "../media-store";
import type { Session } from "../session";
import { useSession } from "../use-session";
import { Notes, Progress, type State } from "./progress";
import { runExport, runSound } from "./run";

const SIZES = [
  { value: "720", label: "720p" },
  { value: "1080", label: "1080p" },
  { value: "2160", label: "4K" },
];
const KINDS = [
  { value: "video", label: "Video" },
  { value: "sound", label: "Sound" },
  { value: "picture", label: "Picture" },
] as const;
type Kind = (typeof KINDS)[number]["value"];
const SAVE = { video: "Export MP4", sound: "Export WAV", picture: "Export PNG" };
const KEY = "arture:video-export";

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
  const [kind, setKind] = useState<Kind>("video");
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
    const cut = session.tl.store.cut();
    const title = safeName(localDocs.get(session.id)?.title ?? "video");
    if (kind === "picture") return void picture(cut, title);
    const onPart = (part: number) => setState({ at: "busy", part, since });
    const job = kind === "sound" ? runSound(cut, onPart) : runExport(cut, size, onPart);
    cancel.current = job.cancel;
    const r = await job.result;
    cancel.current = null;
    if (!r.ok) return setState(r.cancelled ? { at: "idle" } : { at: "failed", error: r.error });
    await saved(`${title}.${kind === "sound" ? "wav" : "mp4"}`, r.file);
  };
  const saved = async (name: string, blob: Blob) => {
    await download([{ name, blob }], name);
    setState({ at: "idle" });
    onOpenChange(false);
    toast(`Exported ${name}`, {
      description: `${(blob.size / 1024 / 1024).toFixed(1)} MB saved to your downloads`,
    });
  };

  const picture = async (cut: Cut, title: string) => {
    try {
      const frame = Math.max(0, Math.min(session.player.frame, end - 1));
      const blob = await pictureOf(cut, frame, size, media.get);
      await saved(`${title} ${clock(frame / project.fps).replace(":", ".")}.png`, blob);
    } catch (e) {
      setState({ at: "failed", error: e instanceof Error ? e.message : String(e) });
    }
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
          <Progress state={state} onCancel={kind === "picture" ? null : () => cancel.current?.()} />
        ) : (
          <>
            <SegmentedControl
              label="Save as"
              items={KINDS}
              value={kind}
              onChange={(k) => {
                setKind(k);
                setState({ at: "idle" });
              }}
              className="w-full [&>*]:flex-1"
            />
            {kind === "sound" ? (
              <p className="text-fg-muted text-xs">All that is heard, without the picture.</p>
            ) : (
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
                  {kind === "picture" ? (
                    `${w} × ${h}, the frame at the playhead`
                  ) : (
                    <>
                      {w} × {h}, {project.fps} fps, {clock(seconds)}, up to{" "}
                      {Math.max(
                        1,
                        Math.round(
                          ((videoBitrate(size, project.fps) + AUDIO_BITRATE) * seconds) / 8e6,
                        ),
                      )}{" "}
                      MB
                    </>
                  )}
                </p>
              </div>
            )}
            {kind === "video" && <Notes codecs={codecs} />}
            {state.at === "failed" && (
              <p role="alert" className="text-danger-text text-xs">
                {state.error}
              </p>
            )}
            <Button
              variant="primary"
              className="w-full"
              disabled={!end || (kind === "video" && !codecs?.video)}
              onClick={() => void go()}
            >
              <Download strokeWidth={1.5} aria-hidden />
              {state.at === "failed" ? "Try again" : SAVE[kind]}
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
