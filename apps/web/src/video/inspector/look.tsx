import { Button, cn } from "@arture/ui";
import { FILTERS, FilterName, type Footage, isPlain, type Look, sourceAt } from "@arture/video";
import { drawLook, loadShader } from "@arture/video/media";
import { useEffect, useId, useRef } from "react";
import { Fold, Slider } from "../controls";
import type { Session } from "../session";
import type { Edit } from "./edit";

const TONES: { key: keyof Look; label: string; min: number }[] = [
  { key: "brightness", label: "Brightness", min: -100 },
  { key: "contrast", label: "Contrast", min: -100 },
  { key: "highlights", label: "Highlights", min: -100 },
  { key: "shadows", label: "Shadows", min: -100 },
  { key: "saturation", label: "Saturation", min: -100 },
  { key: "warmth", label: "Warmth", min: -100 },
  { key: "tint", label: "Tint", min: -100 },
  { key: "sharpness", label: "Sharpness", min: 0 },
  { key: "vignette", label: "Vignette", min: 0 },
  { key: "blur", label: "Blur", min: 0 },
];
const NONE = "none";
const TILES = [NONE, ...FilterName.options] as const;
const [W, H] = [148, 96];

// filters shown on the clip itself, and the tones on top of them
export function LookProps({
  session,
  clip,
  live,
  set,
}: Edit & { session: Session; clip: Footage }) {
  const look = clip.look ?? {};
  const name = useId();
  const to = (props: Partial<Look>) => ({ look: { ...look, ...props } });
  // nothing set is no look at all
  const write = (label: string, props: Partial<Look>) => {
    const next = to(props).look;
    set(label, { look: isPlain(next) ? (null as never) : next });
  };
  return (
    <Fold title="Look" set={!isPlain(look)}>
      <fieldset className="grid grid-cols-3 gap-x-1 gap-y-1.5 max-md:grid-cols-5">
        <legend className="sr-only">Filter</legend>
        <Samples session={session} clip={clip}>
          {TILES.map((f) => {
            const on = (look.filter ?? NONE) === f;
            const label = f === NONE ? "None" : FILTERS[f].label;
            return (
              <label key={f} className="group relative min-w-0">
                <input
                  type="radio"
                  name={name}
                  checked={on}
                  aria-label={label}
                  onChange={() =>
                    write("Filter", { filter: f === NONE ? undefined : f, amount: undefined })
                  }
                  className="peer sr-only"
                />
                <canvas
                  data-look={f}
                  width={W}
                  height={H}
                  aria-hidden
                  className="aspect-[37/24] w-full rounded-sm bg-surface-active outline-1 outline-border-strong group-hover:outline-border-control peer-checked:outline-2 peer-checked:outline-fg peer-focus-visible:outline-2 peer-focus-visible:outline-ring peer-focus-visible:outline-offset-2"
                />
                <span
                  aria-hidden
                  className={cn("mt-1 block truncate text-[11px] text-fg-muted", on && "text-fg")}
                >
                  {label}
                </span>
              </label>
            );
          })}
        </Samples>
      </fieldset>
      {look.filter && (
        <Slider
          label="Strength"
          value={look.amount ?? 100}
          max={100}
          unit="%"
          onLive={(amount) => live(to({ amount }))}
          onCommit={(amount) => write("Filter strength", { amount })}
        />
      )}
      <div className="border-border border-t pt-2">
        {TONES.map(({ key, label, min }) => (
          <Slider
            key={key}
            label={label}
            value={(look[key] as number | undefined) ?? 0}
            min={min}
            max={100}
            onLive={(v) => live(to({ [key]: v }))}
            onCommit={(v) => write(label, { [key]: v })}
          />
        ))}
      </div>
      <Button
        className="w-full"
        disabled={isPlain(look)}
        onClick={() => set("Reset the look", { look: null as never })}
      >
        Reset
      </Button>
    </Fold>
  );
}

// paints every sample from one small picture of the clip, again once a better one is there
function Samples({
  session,
  clip,
  children,
}: {
  session: Session;
  clip: Footage;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { asset, type } = clip;
  const at = type === "video" ? sourceAt(clip, clip.start + clip.dur / 2) : 0;
  const { thumbs, tl } = session;
  const { fps } = tl.store.project;
  useEffect(() => {
    const paint = () => {
      const p = type === "video" ? thumbs.video(asset, at / fps, 1) : thumbs.image(asset);
      if (!p || !ref.current) return;
      for (const c of ref.current.querySelectorAll<HTMLCanvasElement>("[data-look]")) {
        const f = FilterName.safeParse(c.dataset.look).data;
        drawLook(c.getContext("2d")!, p, f ? { filter: f } : {});
      }
    };
    void loadShader().then(paint);
    return thumbs.onReady(paint);
  }, [thumbs, asset, type, at, fps]);
  return (
    <div ref={ref} className="contents">
      {children}
    </div>
  );
}
