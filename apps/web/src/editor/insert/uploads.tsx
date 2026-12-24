"use client";

import type { Engine } from "@arture/engine";
import { Button, cn } from "@arture/ui";
import { Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { blobs, type LocalFile } from "@/lib/blobs";
import { cloud } from "@/lib/cloud-copy";
import { Asset } from "@/server/uploads-schema";
import { addFiles, placeFile, sync } from "../upload";
import type { Viewport } from "../viewport";

type Item = LocalFile | (Omit<LocalFile, "blob"> & { blob?: undefined });
const Listed = z.object({ ok: z.literal(true), assets: z.array(Asset) });

// local files first, then cloud ones this browser does not hold
async function load(): Promise<Item[]> {
  const local = await blobs.all();
  // a visitor without a session has nothing in the cloud
  const { data: session } = await authClient.getSession().catch(() => ({ data: null }));
  const r = session && (await fetch("/api/uploads").catch(() => null));
  const json = r?.ok ? Listed.safeParse(await r.json()) : null;
  const have = new Set(local.map((f) => f.sha));
  const remote = (json?.success ? json.data.assets : [])
    .filter((a) => !have.has(a.sha256))
    .map((a) => ({
      sha: a.sha256,
      name: a.name,
      mime: a.mime,
      bytes: a.bytes,
      width: a.width,
      height: a.height,
      url: a.url,
      createdAt: Date.parse(a.createdAt),
    }));
  return [...local, ...remote];
}

function Thumb({ f }: { f: Item }) {
  const [src, setSrc] = useState(f.blob ? undefined : f.url);
  useEffect(() => {
    if (!f.blob) return;
    const u = URL.createObjectURL(f.blob);
    setSrc(u);
    return () => URL.revokeObjectURL(u);
  }, [f.blob]);
  return src ? (
    // biome-ignore lint/performance/noImgElement: object urls and user uploads, not next images
    <img src={src} alt="" draggable={false} className="size-full object-cover" />
  ) : null;
}

export function UploadsTab({
  vp,
  engine,
  pageId,
}: {
  vp: Viewport;
  engine: Engine;
  pageId: string;
}) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [over, setOver] = useState(false);
  const [missing, setMissing] = useState<string[]>(cloud.missing);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    const refresh = () =>
      void load().then((l) => {
        if (!live) return;
        setItems(l);
        setMissing(cloud.missing);
      });
    refresh();
    const off = blobs.onChange(refresh);
    return () => {
      live = false;
      off();
    };
  }, []);

  const add = (files: File[]) => {
    if (files.length)
      void addFiles(vp, engine, pageId, files).then(() => setMissing(cloud.missing));
  };

  return (
    <>
      <div className="shrink-0 space-y-2 border-border border-b p-3">
        <input
          ref={input}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          className="hidden"
          aria-label="Choose images to upload"
          onChange={(e) => {
            add([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
        <Button className="w-full" onClick={() => input.current?.click()}>
          <Upload size={14} strokeWidth={1.5} aria-hidden />
          Upload images
        </Button>
        <p className="text-center text-[11px] text-fg-subtle">
          PNG, JPG, WebP, GIF or AVIF up to 20 MB
        </p>
      </div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: drop target; the button above is the accessible path */}
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto p-2 outline-offset-[-6px]",
          over && "bg-surface-hover outline-2 outline-ring outline-dashed",
        )}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOver(false);
          add([...e.dataTransfer.files]);
        }}
      >
        {missing.length > 0 && (
          <p
            role="status"
            className="mb-2 rounded-sm border border-border px-2 py-1.5 text-[11px] text-fg-muted"
          >
            Uploads stay in this browser for now. Cloud copies need{" "}
            {missing.map((k, i) => (
              <span key={k}>
                {i > 0 && ", "}
                <code className="font-mono text-fg">{k}</code>
              </span>
            ))}{" "}
            on the server.
          </p>
        )}
        {items === null ? (
          <div className="grid grid-cols-2 gap-2" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-square animate-pulse rounded-sm bg-surface-hover" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="px-2 py-10 text-center text-xs">
            <p className="font-medium text-fg">No uploads yet</p>
            <p className="mt-1 text-fg-muted">Drop images here, onto the canvas, or paste them.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-2">
            {items.map((f) => (
              <li key={f.sha} className="relative">
                <button
                  type="button"
                  aria-label={`Add ${f.name || "image"}`}
                  onClick={() => {
                    placeFile(vp, engine, pageId, f as LocalFile);
                    void sync(engine);
                  }}
                  className="block aspect-square w-full overflow-hidden rounded-sm bg-surface-hover hover:opacity-90 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
                >
                  <Thumb f={f} />
                </button>
                {!f.url && (
                  <span className="pointer-events-none absolute bottom-1 left-1 rounded-sm bg-black/60 px-1 py-0.5 text-[10px] text-white">
                    This device
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
