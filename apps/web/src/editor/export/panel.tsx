"use client";

import type { Engine } from "@arture/engine";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
  toast,
} from "@arture/ui";
import { Download } from "lucide-react";
import { type ReactNode, useState } from "react";
import type { Out } from "./files";
import type { RasterFormat } from "./raster";

type Format = RasterFormat | "svg" | "pdf" | "pptx";
// one file for the whole design, however many pages
const WHOLE = ["pdf", "pptx"];
type Opts = { format: Format; scale: number; pages: "current" | "all"; transparent: boolean };
const KEY = "arture:export";
const DEFAULTS: Opts = { format: "png", scale: 2, pages: "current", transparent: false };

const FORMATS = [
  { value: "png", label: "PNG" },
  { value: "jpg", label: "JPG" },
  { value: "webp", label: "WebP" },
  { value: "svg", label: "SVG" },
  { value: "pdf", label: "PDF" },
  { value: "pptx", label: "PPTX" },
] as const;
const HINT: Record<Format, string> = {
  png: "Sharp image, keeps transparency",
  jpg: "Smallest image for photos",
  webp: "Small image for the web",
  svg: "Vector, editable in other tools",
  pdf: "Vector with selectable text, for print",
  pptx: "Slides with editable text and shapes",
};

function saved(): Opts {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
}

export async function runExport(engine: Engine, pageId: string, title: string, o: Opts) {
  const [{ ensureFont }, { usedFonts }, { download, safeName }] = await Promise.all([
    import("@/lib/font-catalogue"),
    import("../used-fonts"),
    import("./files"),
  ]);
  const ids = o.pages === "all" ? engine.store.pages().map((p) => p.id) : [pageId];
  const name = safeName(title);
  await Promise.all(usedFonts(engine).map(ensureFont));
  await document.fonts.ready;
  if (o.format === "pdf") {
    const { pdfPages } = await import("./pdf");
    return download([await pdfPages(engine, ids, name)], name);
  }
  if (o.format === "pptx") {
    const { pptxPages } = await import("./pptx");
    return download([await pptxPages(engine, ids, name)], name);
  }
  const files: Out[] = [];
  const { svgPage } = o.format === "svg" ? await import("./svg") : { svgPage: null };
  const { rasterPage } = await import("./raster");
  for (const [i, id] of ids.entries()) {
    const n = ids.length > 1 ? `${name}-${i + 1}` : name;
    files.push(
      svgPage
        ? await svgPage(engine, id, n)
        : await rasterPage(engine, id, n, {
            format: o.format as RasterFormat,
            scale: o.scale,
            transparent: o.transparent,
          }),
    );
  }
  return download(files, name);
}

export function ExportMenu({
  engine,
  pageId,
  title,
  open,
  onOpenChange,
  children,
}: {
  engine: Engine | undefined;
  pageId: string;
  title: () => string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  children: ReactNode;
}) {
  const [o, setO] = useState<Opts>(saved);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<Opts>) => {
    const next = { ...o, ...p };
    setO(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  const page = engine?.store.get(pageId);
  const count = engine?.store.pages().length ?? 1;
  const raster = o.format !== "svg" && !WHOLE.includes(o.format);
  const pages = count < 2 ? "current" : o.pages;

  const go = async () => {
    if (!engine) return;
    setBusy(true);
    try {
      const out = await runExport(engine, pageId, title(), { ...o, pages });
      toast(`Exported ${out.name}`, {
        description: `${(out.blob.size / 1024 / 1024).toFixed(2)} MB saved to your downloads`,
      });
      onOpenChange(false);
    } catch (e) {
      toast("Export failed", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3 p-3" aria-label="Export">
        <Field label="Format">
          <SegmentedControl
            label="Format"
            items={FORMATS}
            value={o.format}
            onChange={(format) => set({ format, ...(format === "pptx" && { pages: "all" }) })}
            className="w-full [&>*]:flex-1"
          />
          <p className="mt-1.5 text-[11px] text-fg-subtle">{HINT[o.format]}</p>
          {o.format === "pptx" && engine && (
            <p className="text-[11px] text-fg-subtle">{typefaces(engine)}</p>
          )}
        </Field>
        {raster && (
          <Field label="Size">
            <SegmentedControl
              label="Size"
              items={[1, 2, 3, 4].map((s) => ({ value: String(s), label: `${s}x` }))}
              value={String(o.scale)}
              onChange={(v) => set({ scale: Number(v) })}
              className="w-full [&>*]:flex-1"
            />
            {page && (
              <p className="mt-1.5 text-[11px] text-fg-subtle tabular-nums">
                {page.w * o.scale} × {page.h * o.scale} px
              </p>
            )}
          </Field>
        )}
        {count > 1 && (
          <Field label="Pages">
            <SegmentedControl
              label="Pages"
              items={[
                { value: "current", label: "This page" },
                { value: "all", label: `All ${count}` },
              ]}
              value={pages}
              onChange={(v) => set({ pages: v })}
              className="w-full [&>*]:flex-1"
            />
            {pages === "all" && !WHOLE.includes(o.format) && (
              <p className="mt-1.5 text-[11px] text-fg-subtle">One file per page, in a zip</p>
            )}
          </Field>
        )}
        {(o.format === "png" || o.format === "webp") && (
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={o.transparent}
              onChange={(e) => set({ transparent: e.target.checked })}
              className="size-3.5 accent-(--brand)"
            />
            Transparent background
          </label>
        )}
        <Button className="w-full" disabled={busy || !engine} onClick={() => void go()}>
          <Download size={14} strokeWidth={1.5} aria-hidden />
          {busy ? "Exporting…" : "Download"}
        </Button>
      </PopoverContent>
    </Popover>
  );
}

// a presentation draws its words with the typefaces of the computer it is opened on
function typefaces(engine: Engine) {
  const used = usedFonts(engine);
  if (!used.length) return null;
  const names = new Intl.ListFormat("en").format(used);
  return `Looks right with ${names} installed`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 font-medium text-fg-muted text-xs">{label}</p>
      {children}
    </div>
  );
}
