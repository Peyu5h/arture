"use client";

import { type FieldId, LOOKS, PIECE, type PieceBrief } from "@arture/ai-client/piece";
import { cn, toast } from "@arture/ui";
import { DetailsCard } from "@arture/ui/agent";
import { ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";
import { UPLOAD_MIME } from "@/server/uploads-schema";
import { type OwnPhoto, ownPhoto, pictureOf } from "./photo";
import { LookPreview } from "./preview";
import type { Held } from "./use-piece";

// asked before anything is drawn: what only they know, how it should look, a picture of theirs
export function PieceCard({
  held: { kind, facts },
  onDraw,
  onClose,
}: {
  held: Held;
  onDraw: (piece: PieceBrief) => void;
  onClose: () => void;
}) {
  const { name, fields } = PIECE[kind];
  const [values, setValues] = useState<Partial<Record<FieldId, string>>>(facts);
  const [look, setLook] = useState<string>();
  const [photo, setPhoto] = useState<OwnPhoto>();
  const [loading, setLoading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const word = (values.who ?? values.shop ?? values.what ?? "").trim().split(/\s+/)[0]!.slice(0, 9);

  const draw = (stand: boolean) => {
    const said = fields.flatMap(({ id }) => {
      const v = values[id]?.trim();
      return v ? [[id, v] as const] : [];
    });
    const samples = stand
      ? fields.filter((f) => f.sample && !said.some(([id]) => id === f.id)).map((f) => f.id)
      : [];
    const from = fields.flatMap((f) => (samples.includes(f.id) ? [[f.id, f.sample] as const] : []));
    onDraw({
      kind,
      facts: Object.fromEntries([...said, ...from]),
      ...(samples.length && { samples }),
      ...(look && { look }),
      ...(photo && { photo }),
    });
  };
  const add = async (f?: File) => {
    if (!f) return;
    setLoading(true);
    const got = await ownPhoto(f);
    setLoading(false);
    if (typeof got === "string") toast("Could not add file", { description: got });
    else setPhoto(got);
  };
  return (
    <DetailsCard
      title={`Details for the ${name}`}
      fields={fields}
      values={values}
      onChange={(id, v) => setValues((all) => ({ ...all, [id]: v }))}
      onDraw={() => draw(false)}
      onSamples={() => draw(true)}
      onClose={onClose}
    >
      <fieldset className="min-w-0">
        <legend className="mb-1 flex w-full justify-between text-fg-muted text-xs">
          Style <span className="text-fg-subtle">{look ? "" : "Arture picks if you do not"}</span>
        </legend>
        <div className="grid grid-cols-4 gap-1.5">
          {LOOKS[kind].map((l) => (
            <button
              key={l.id}
              type="button"
              aria-label={l.name}
              aria-pressed={look === l.id}
              title={l.name}
              onClick={() => setLook(look === l.id ? undefined : l.id)}
              className={cn(
                "overflow-hidden rounded-[6px] border border-border transition-[border-color,box-shadow] hover:border-border-control focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1",
                look === l.id && "border-fg ring-2 ring-fg",
              )}
            >
              <LookPreview look={l} word={word || undefined} />
            </button>
          ))}
        </div>
      </fieldset>
      <input
        ref={file}
        type="file"
        hidden
        accept={UPLOAD_MIME.join()}
        aria-label="A photo or logo"
        onChange={(e) => {
          void add(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {photo ? (
        <p className="flex items-center gap-2 text-fg-muted text-xs">
          {/* biome-ignore lint/performance/noImgElement: a small data url */}
          <img src={pictureOf(photo.id)} alt="" className="size-9 rounded-[6px] object-cover" />
          <span className="flex-1">Your picture goes in</span>
          <button
            type="button"
            aria-label="Remove the picture"
            onClick={() => setPhoto(undefined)}
            className="grid size-7 place-items-center rounded-[6px] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        </p>
      ) : (
        <button
          type="button"
          disabled={loading}
          onClick={() => file.current?.click()}
          className="flex h-8 items-center gap-2 self-start rounded-[8px] px-2 text-fg-muted text-sm transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active disabled:opacity-60"
        >
          <ImagePlus size={15} strokeWidth={1.5} />
          {loading ? "Adding" : "Add a photo or logo"}
        </button>
      )}
    </DetailsCard>
  );
}
