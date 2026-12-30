"use client";

import type { BrandKit } from "@arture/schema";
import { toast } from "@arture/ui";
import { ImagePlus, Plus, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { FontPicker } from "@/editor/font-picker";
import { blobs } from "@/lib/blobs";
import { UPLOAD_MIME } from "@/server/uploads-schema";

const thin = { strokeWidth: 1.5 };
const REMOVE =
  "absolute -top-1.5 -right-1.5 hidden size-4 items-center justify-center rounded-full border border-border-strong bg-surface text-fg-muted group-focus-within:flex group-hover:flex hover:text-fg focus-visible:flex focus-visible:outline-2 focus-visible:outline-ring";

type Props = { kit: BrandKit; edit: (p: Partial<BrandKit>) => void };

// a brand: logo, colours, two faces, and whether Arture keeps to it
export function BrandFields({ kit, edit }: Props) {
  return (
    <div className="space-y-2">
      <Logo kit={kit} edit={edit} />
      <Colours kit={kit} edit={edit} />
      <Row label="Headings">
        <FontPicker
          label="Heading font"
          value={kit.heading.family}
          onPick={({ family, weight }) => edit({ heading: { family, weight } })}
        />
      </Row>
      <Row label="Body">
        <FontPicker
          label="Body font"
          value={kit.body.family}
          onPick={({ family, weight }) => edit({ body: { family, weight } })}
        />
      </Row>
      <label className="flex h-7 items-center justify-between gap-2 text-fg-muted text-xs">
        Arture uses it in new designs
        <input
          type="checkbox"
          checked={kit.auto}
          onChange={(e) => edit({ auto: e.target.checked })}
          className="size-3.5 accent-(--fg) focus-visible:outline-2 focus-visible:outline-ring"
        />
      </label>
    </div>
  );
}

function Logo({ kit, edit }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const url = useLogo(kit.logo?.sha);
  const take = async (f: File | undefined) => {
    if (!f) return;
    const { readLogo } = await import("@/lib/logo");
    const got = await readLogo(f);
    if (typeof got === "string") return void toast("Could not use this logo", { description: got });
    const { colors } = kit;
    edit(got);
    if (got.colors)
      toast("Colours taken from your logo", {
        action: { label: "Undo", onClick: () => edit({ colors }) },
      });
  };
  return (
    <div className="group relative">
      <button
        type="button"
        aria-label={kit.logo ? "Replace logo" : "Add logo"}
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void take(e.dataTransfer.files[0]);
        }}
        className="flex h-16 w-full items-center justify-center gap-2 rounded-sm border border-border-strong border-dashed text-fg-muted text-xs hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring data-[has=true]:border-solid data-[has=true]:bg-white data-[has=true]:p-2 data-[has=true]:hover:border-border-control"
        data-has={!!url}
      >
        {url ? (
          // biome-ignore lint/performance/noImgElement: a small file of their own
          <img src={url} alt="Your logo" className="max-h-full max-w-full object-contain" />
        ) : (
          <>
            <ImagePlus size={14} {...thin} /> Add logo
          </>
        )}
      </button>
      {url && (
        <button
          type="button"
          aria-label="Remove logo"
          onClick={() => edit({ logo: undefined })}
          className={REMOVE}
        >
          <X size={10} {...thin} />
        </button>
      )}
      <input
        ref={input}
        type="file"
        aria-label="Logo file"
        accept={[...UPLOAD_MIME, "image/svg+xml"].join()}
        className="hidden"
        onChange={(e) => {
          void take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function useLogo(sha: string | undefined) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    setUrl(undefined);
    if (!sha) return;
    let made: string | undefined;
    let gone = false;
    void blobs.get(sha).then((f) => {
      if (!f || gone) return;
      made = URL.createObjectURL(f.blob);
      setUrl(made);
    });
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [sha]);
  return url;
}

function Colours({ kit, edit }: Props) {
  const { colors } = kit;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {colors.map((c, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: colours are positional slots
        <div key={i} className="group relative">
          <label
            className="block size-7 rounded-sm border border-border-strong hover:border-border-control focus-within:ring-1 focus-within:ring-ring"
            style={{ background: c }}
          >
            <input
              type="color"
              value={c}
              onChange={(e) =>
                edit({ colors: colors.map((x, j) => (j === i ? e.target.value : x)) })
              }
              aria-label={`Brand colour ${i + 1}`}
              className="absolute inset-0 size-full cursor-default opacity-0"
            />
          </label>
          {colors.length > 1 && (
            <button
              type="button"
              aria-label={`Remove brand colour ${i + 1}`}
              onClick={() => edit({ colors: colors.filter((_, j) => j !== i) })}
              className={REMOVE}
            >
              <X size={10} {...thin} />
            </button>
          )}
        </div>
      ))}
      {colors.length < 5 && (
        <button
          type="button"
          aria-label="Add brand colour"
          onClick={() => edit({ colors: [...colors, "#e5482a"] })}
          className="flex size-7 items-center justify-center rounded-sm border border-border-strong border-dashed text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
        >
          <Plus size={13} {...thin} />
        </button>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex h-7 items-center justify-between gap-2">
      <span className="text-fg-muted text-xs">{label}</span>
      {children}
    </div>
  );
}
