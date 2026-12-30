import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
  toast,
} from "@arture/ui";
import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { download, safeName } from "@/editor/export/files";
import { Slider } from "@/editor/slider";
import { localDocs } from "@/lib/local-docs";
import type { Session } from "../session";
import { encode, type Format as Flat, render } from "./render";

type Format = Flat | "psd";
const KEY = "arture:photo-export";
const Options = z.object({
  format: z.enum(["png", "jpg", "webp", "psd"]).catch("jpg"),
  scale: z.enum(["0.25", "0.5", "1", "2"]).catch("1"),
  quality: z.number().min(10).max(100).catch(90),
});
type Options = z.infer<typeof Options>;
const SCALES = [
  { value: "0.25", label: "¼" },
  { value: "0.5", label: "½" },
  { value: "1", label: "Full" },
  { value: "2", label: "2×" },
] as const;
const FORMATS: { value: Format; label: string }[] = [
  { value: "jpg", label: "JPG" },
  { value: "png", label: "PNG" },
  { value: "webp", label: "WebP" },
  { value: "psd", label: "PSD" },
];
const HINT: Record<Format, string> = {
  jpg: "Small, opens everywhere",
  png: "Every pixel as it is, keeps see-through parts",
  webp: "Smallest, for the web",
  psd: "With all layers, for Photoshop and programs like it",
};
// what every browser can hold in one canvas
const MOST = 8192 * 8192;

const weight = (bytes: number) =>
  bytes < 1e6 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1e6).toFixed(1)} MB`;

function kept(): Options {
  try {
    return Options.parse(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return Options.parse({});
  }
}

export function ExportMenu({
  s,
  quiet = false,
  open,
  onOpenChange,
}: {
  s: Session | null;
  // beside another button that matters more
  quiet?: boolean;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [o, setO] = useState<Options>(kept);
  const [part, setPart] = useState<number | null>(null);
  const job = useRef<AbortController>(null);
  useEffect(() => () => job.current?.abort(), []);
  const set = (p: Partial<Options>) => {
    const next = { ...o, ...p };
    setO(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  const size = s?.photo.size ?? { w: 0, h: 0 };
  const layered = o.format === "psd";
  const scale = layered ? 1 : Number(o.scale);
  const [w, h] = [Math.round(size.w * scale), Math.round(size.h * scale)];
  const large = w * h > MOST;

  const go = async () => {
    if (!s) return;
    const ac = new AbortController();
    job.current = ac;
    setPart(0);
    try {
      const { format } = o;
      const blob =
        format === "psd"
          ? await import("../psd/save").then((m) => m.savePsd(s, setPart, ac.signal))
          : await encode(await render(s, scale, setPart, ac.signal), format, o.quality);
      const name = `${safeName(localDocs.get(s.id)?.title ?? "photo")}.${format}`;
      await download([{ name, blob }], name);
      toast(`Exported ${name}`, {
        description: `${w} × ${h}, ${weight(blob.size)}`,
      });
      onOpenChange(false);
    } catch (e) {
      if (!ac.signal.aborted)
        toast.error("Export failed", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setPart(null);
    }
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant={quiet ? "ghost" : "primary"}
          data-anim="export"
          disabled={!s || s.photo.empty}
          className="anim ml-1 tabular-nums"
        >
          <Download strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
          {part === null ? "Export" : `${Math.round(part * 100)}%`}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3 p-3" aria-label="Export">
        <div>
          <p className="mb-1.5 font-medium text-fg-muted text-xs">Format</p>
          <SegmentedControl
            label="Format"
            items={FORMATS}
            value={o.format}
            onChange={(format) => set({ format })}
            className="w-full [&>*]:flex-1"
          />
          <p className="mt-1.5 text-2xs text-fg-subtle">{HINT[o.format]}</p>
        </div>
        <div>
          {!layered && (
            <>
              <p className="mb-1.5 font-medium text-fg-muted text-xs">Size</p>
              <SegmentedControl
                label="Size"
                items={SCALES}
                value={o.scale}
                onChange={(v) => set({ scale: v })}
                className="w-full [&>*]:flex-1"
              />
            </>
          )}
          <p className="mt-1.5 text-2xs text-fg-subtle tabular-nums">
            {large ? "Too large for a browser to write, choose a smaller size" : `${w} × ${h}`}
          </p>
        </div>
        {(o.format === "jpg" || o.format === "webp") && (
          <Slider
            label="Quality"
            min={10}
            max={100}
            value={o.quality}
            onChange={(quality) => set({ quality })}
          />
        )}
        {part === null ? (
          <Button variant="primary" className="w-full" disabled={large} onClick={() => void go()}>
            <Download strokeWidth={1.5} aria-hidden />
            Export {o.format === "webp" ? "WebP" : o.format.toUpperCase()}
          </Button>
        ) : (
          <Button className="w-full" onClick={() => job.current?.abort()}>
            Cancel
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
