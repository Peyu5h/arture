"use client";

import { PHOTO_RATIOS, type PhotoEdit } from "@arture/schema";
import { Button, cn, Input } from "@arture/ui";
import { useEffect, useState } from "react";

type Kind = PhotoEdit["edit"];
export const DOING: Record<Kind, string> = {
  cutout: "Removing the background",
  erase: "Erasing",
  expand: "Painting in new edges",
  enhance: "Enhancing",
};
const DID: Record<Kind, string> = {
  cutout: "Background removed.",
  erase: "Erased.",
  expand: "Photo expanded.",
  enhance: "Photo enhanced.",
};

function Seconds() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="tabular-nums">{n} s</span>;
}

type Shown = { edit: Kind; stop: () => void } | null;

// the four edits of a photo as buttons, wherever the photo is
export function EditButtons({
  off,
  cut,
  suggested,
  busy,
  done,
  error,
  start,
}: {
  off: boolean;
  // its background is gone already
  cut: boolean;
  suggested?: string | undefined;
  busy: Shown;
  done?: Kind | undefined;
  error?: string | undefined;
  start: (edit: PhotoEdit) => void;
}) {
  const [open, setOpen] = useState<"erase" | "expand" | null>(null);
  const [what, setWhat] = useState("");
  const run = (edit: PhotoEdit) => {
    setOpen(null);
    start(edit);
  };
  const toggle = (which: "erase" | "expand") => setOpen((o) => (o === which ? null : which));

  return (
    <div className="space-y-1.5">
      <Button
        className="w-full text-xs"
        disabled={off || cut}
        onClick={() => run({ edit: "cutout" })}
      >
        Remove background
      </Button>
      <div className="grid grid-cols-3 gap-1.5">
        <Button
          className="px-0 text-xs"
          disabled={off}
          aria-expanded={open === "erase"}
          onClick={() => toggle("erase")}
        >
          Erase
        </Button>
        <Button
          className="px-0 text-xs"
          disabled={off || cut}
          aria-expanded={open === "expand"}
          onClick={() => toggle("expand")}
        >
          Expand
        </Button>
        <Button className="px-0 text-xs" disabled={off} onClick={() => run({ edit: "enhance" })}>
          Enhance
        </Button>
      </div>
      {open === "erase" && !busy && (
        <form
          className="flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (what.trim()) run({ edit: "erase", what });
          }}
        >
          <Input
            autoFocus
            aria-label="What to erase"
            placeholder="Name it, such as red cup"
            maxLength={60}
            value={what}
            onChange={(e) => setWhat(e.target.value)}
            className="h-7 text-xs"
          />
          <Button type="submit" className="text-xs" disabled={!what.trim()}>
            Erase it
          </Button>
        </form>
      )}
      {open === "expand" && !busy && (
        <fieldset>
          <legend className="pb-1 text-fg-muted text-xs">
            New shape{suggested && `, ${suggested} fits best here`}
          </legend>
          <div className="grid grid-cols-6 gap-1">
            {PHOTO_RATIOS.map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => run({ edit: "expand", ratio })}
                className={cn(
                  "h-7 rounded-sm border border-border text-xs tabular-nums hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active",
                  ratio === suggested && "border-border-control",
                )}
              >
                {ratio}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {busy && (
        <div className="flex items-center justify-between gap-2 text-fg-muted text-xs">
          <p>
            <span role="status">{DOING[busy.edit]}</span>, <Seconds /> of about 20
          </p>
          <button
            type="button"
            onClick={busy.stop}
            className="rounded-xs px-1 hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
          >
            Stop
          </button>
        </div>
      )}
      {!open && done && (
        <p role="status" className="text-fg-muted text-xs">
          {DID[done]}
        </p>
      )}
      {!open && error && (
        <p role="alert" className="text-danger-text text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
