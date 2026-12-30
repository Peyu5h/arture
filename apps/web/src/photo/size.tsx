import { type Photo, resize, resizeCanvas, SIDE } from "@arture/photo";
import {
  Button,
  cn,
  Dialog,
  DialogContent,
  DialogFooter,
  Input,
  SegmentedControl,
} from "@arture/ui";
import { type FormEvent, useState } from "react";
import type { Session } from "./session";

type Kind = "picture" | "canvas";
const NOTES: Record<Kind, string> = {
  picture: "Everything on it grows or shrinks along.",
  canvas: "Room is added or cut away at the sides. What is there stays as large as it is.",
};
const PLACES = [0, 0.5, 1];
const NAMES = [
  ["Top left", "Top", "Top right"],
  ["Left", "Middle", "Right"],
  ["Bottom left", "Bottom", "Bottom right"],
];

// the size of the picture with all that is on it, or of the room it lies in
export function SizeWindow({ s }: { s: Session }) {
  const kind = s.window === "canvas" ? "canvas" : "picture";
  return (
    <Dialog
      open={s.window === "picture" || s.window === "canvas"}
      onOpenChange={(open) => !open && s.set("window", null)}
    >
      <DialogContent title="Size" description={NOTES[kind]}>
        <SegmentedControl
          label="What to change"
          items={[
            { value: "picture", label: "The picture" },
            { value: "canvas", label: "The room around it" },
          ]}
          value={kind}
          onChange={(to) => s.set("window", to)}
          className="[&>*]:flex-1"
        />
        <SizeForm
          key={kind}
          photo={s.photo}
          kind={kind}
          done={() => {
            s.set("window", null);
            s.camera.fit(s.photo.size);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

const right = (n: number) => Number.isInteger(n) && n > 0 && n <= SIDE;

function SizeForm({ photo, kind, done }: { photo: Photo; kind: Kind; done: () => void }) {
  const { w: w0, h: h0 } = photo.size;
  const [size, setSize] = useState({ w: String(w0), h: String(h0) });
  const [kept, setKept] = useState(kind === "picture");
  const [anchor, setAnchor] = useState<[number, number]>([0.5, 0.5]);
  const [w, h] = [Number(size.w), Number(size.h)];
  const ok = right(w) && right(h);

  const change = (side: "w" | "h", text: string) => {
    const next = { ...size, [side]: text };
    const n = Number(text);
    if (kept && n > 0) {
      if (side === "w") next.h = String(Math.max(1, Math.round((n * h0) / w0)));
      else next.w = String(Math.max(1, Math.round((n * w0) / h0)));
    }
    setSize(next);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    if (kind === "picture") resize(photo, w, h);
    else resizeCanvas(photo, w, h, ...anchor);
    done();
  };
  const field = (side: "w" | "h", label: string) => (
    <div className="min-w-0 flex-1">
      <label htmlFor={`photo-${side}`} className="text-fg-muted text-xs">
        {label}
      </label>
      <Input
        id={`photo-${side}`}
        autoFocus={side === "w"}
        onFocus={(e) => e.currentTarget.select()}
        type="number"
        min={1}
        max={SIDE}
        step={1}
        value={size[side]}
        onChange={(e) => change(side, e.target.value)}
        className="mt-1 tabular-nums"
      />
    </div>
  );
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex gap-2">
        {field("w", "Width")}
        {field("h", "Height")}
      </div>
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={kept}
          onChange={(e) => setKept(e.target.checked)}
          className="size-3.5 accent-(--accent)"
        />
        Keep the shape
      </label>
      {kind === "canvas" && <Anchor at={anchor} onChange={setAnchor} />}
      <p role="status" className="min-h-4 text-fg-muted text-xs">
        {ok
          ? `${((w / w0) * 100).toFixed(0)}% wide, ${((h / h0) * 100).toFixed(0)}% high`
          : `Each side can be 1 to ${SIDE} px`}
      </p>
      <DialogFooter>
        <Button type="submit" variant="primary" disabled={!ok || (w === w0 && h === h0)}>
          Change the size
        </Button>
      </DialogFooter>
    </form>
  );
}

// the side the picture stays at
function Anchor({
  at: [ax, ay],
  onChange,
}: {
  at: [number, number];
  onChange: (at: [number, number]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-fg-muted text-xs">Where the picture stays</legend>
      <div className="grid w-fit grid-cols-3 gap-1">
        {PLACES.flatMap((y, row) =>
          PLACES.map((x, col) => {
            const on = x === ax && y === ay;
            const name = NAMES[row]![col]!;
            return (
              <button
                key={name}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={on}
                onClick={() => onChange([x, y])}
                className={cn(
                  "size-7 rounded-xs border border-border-control hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring",
                  on && "border-accent bg-accent hover:bg-accent",
                )}
              />
            );
          }),
        )}
      </div>
    </fieldset>
  );
}
