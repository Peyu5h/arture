import { Button, cn } from "@arture/ui";
import { type Footage, type Mask, MaskShape, maskOf, shownSize } from "@arture/video";
import { useId } from "react";
import { maskOn } from "../choose";
import { Fold, Slider } from "../controls";
import type { Session } from "../session";
import type { Edit } from "./edit";

const HEART = "M12 20C2 13 4 5 8.5 5 10.5 5 12 7 12 8.5 12 7 13.5 5 15.5 5 20 5 22 13 12 20z";
const NONE = "none";
const SHAPES: Record<MaskShape | typeof NONE, { label: string; d: string }> = {
  none: { label: "None", d: "M5 5l14 14M19 5 5 19" },
  ellipse: { label: "Circle", d: "M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0" },
  box: { label: "Box", d: "M4 6h16v12H4z" },
  line: { label: "Half", d: "M3 12h18M6 8V5M12 8V5M18 8V5" },
  band: { label: "Band", d: "M3 8h18M3 16h18" },
  heart: { label: "Heart", d: HEART },
  star: {
    label: "Star",
    d: "m12 4 2.4 5.1 5.6.7-4.1 3.8 1.1 5.5L12 16.4 7 19.1l1.1-5.5L4 9.8l5.6-.7z",
  },
};

// cuts a picture into a shape, which is then set right on the picture
export function MaskProps({
  session,
  clip,
  live,
  set,
}: Edit & { session: Session; clip: Footage }) {
  const { mask } = clip;
  const name = useId();
  const to = (props: Partial<Mask>) => ({ mask: { ...mask!, ...props } });
  const pick = (shape: MaskShape | null) => {
    if (!shape) return set("Mask", { mask: null as never });
    const { store } = session.tl;
    const size = shownSize(store.asset(clip.asset) ?? store.project, store.project, clip.crop);
    const fresh = maskOf(shape, size);
    // it stays where it was when only the shape is another
    const { w, h, ...rest } = mask ?? fresh;
    const even = shape === "band" || mask?.shape === "band" || mask?.shape === "line";
    set("Mask", { mask: { ...rest, w, h, shape, ...(even && { w: fresh.w, h: fresh.h }) } });
    maskOn(session, clip.id);
  };
  return (
    <Fold title="Mask" set={!!mask}>
      <fieldset className="grid grid-cols-7 gap-1">
        <legend className="sr-only">Shape of the mask</legend>
        {([NONE, ...MaskShape.options] as const).map((s) => {
          const on = (mask?.shape ?? NONE) === s;
          return (
            <label key={s} title={SHAPES[s].label} className="relative">
              <input
                type="radio"
                name={name}
                checked={on}
                aria-label={SHAPES[s].label}
                onChange={() => pick(s === NONE ? null : s)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "grid h-8 place-items-center rounded-sm border border-border-strong text-fg-muted hover:border-border-control hover:text-fg peer-focus-visible:outline-2 peer-focus-visible:outline-ring peer-focus-visible:outline-offset-1",
                  on && "border-fg text-fg",
                )}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden
                  className="size-4.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                >
                  <path d={SHAPES[s].d} />
                </svg>
              </span>
            </label>
          );
        })}
      </fieldset>
      {mask && (
        <>
          <Slider
            label="Soft edge"
            value={mask.soft}
            max={100}
            onLive={(soft) => live(to({ soft }))}
            onCommit={(soft) => set("Soft edge", to({ soft }))}
          />
          {mask.shape !== "ellipse" && (
            <Slider
              label="Turn"
              value={Math.round(mask.turn)}
              min={-180}
              max={180}
              unit="°"
              onLive={(turn) => live(to({ turn }))}
              onCommit={(turn) => set("Turn the mask", to({ turn }))}
            />
          )}
          <label className="flex h-7 items-center gap-2 px-2 text-xs">
            <input
              type="checkbox"
              checked={mask.out}
              onChange={(e) => set("Mask", to({ out: e.target.checked }))}
              className="size-3.5 accent-(--brand)"
            />
            Cut a hole instead
          </label>
          <Button className="w-full" onClick={() => maskOn(session, clip.id)}>
            Move it on the picture
          </Button>
        </>
      )}
    </Fold>
  );
}
