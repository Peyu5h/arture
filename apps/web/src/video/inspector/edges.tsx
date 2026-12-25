import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@arture/ui";
import { Blend, type Chroma, type Footage } from "@arture/video";
import { Pipette } from "lucide-react";
import { iconBtn } from "@/editor/toolbar";
import { ColorRow, Fold, Slider } from "../controls";
import type { Session } from "../session";
import type { Edit } from "./edit";

const MIXES: Record<Blend, string> = {
  normal: "Normal",
  darken: "Darken",
  multiply: "Multiply",
  "color-burn": "Colour burn",
  lighten: "Lighten",
  screen: "Screen",
  "color-dodge": "Colour dodge",
  add: "Add",
  overlay: "Overlay",
  "soft-light": "Soft light",
  "hard-light": "Hard light",
  difference: "Difference",
  luminosity: "Luminosity",
};
export const BlendPick = ({ value, onSet }: { value: Blend; onSet: (b: Blend) => void }) => (
  <Select value={value} onValueChange={(v) => onSet(v as Blend)}>
    <SelectTrigger aria-label="Blend">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {Blend.options.map((b) => (
        <SelectItem key={b} value={b}>
          {MIXES[b]}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

// what sets a picture off from the one behind it
export function Edges({ clip, live, set }: Edit & { clip: Footage }) {
  const { radius, shadow, border } = clip;
  const line = (props: Partial<NonNullable<Footage["border"]>>) => {
    const next = { size: 0, color: "#ffffff", ...border, ...props };
    return { border: next.size ? next : (null as never) };
  };
  return (
    <Fold title="Edges and shadow" set={!!(radius || shadow || border)}>
      <Slider
        label="Corners"
        value={radius}
        max={50}
        onLive={(radius) => live({ radius })}
        onCommit={(radius) => set("Round corners", { radius })}
      />
      <Slider
        label="Border"
        value={border?.size ?? 0}
        max={20}
        onLive={(size) => live({ border: { color: "#ffffff", ...border, size } })}
        onCommit={(size) => set("Border", line({ size }))}
      />
      {border && (
        <ColorRow
          label="Border colour"
          value={border.color}
          onLive={(color) => live(line({ color }))}
          onCommit={(color) => set("Border colour", line({ color }))}
        />
      )}
      <Slider
        label="Shadow"
        value={shadow}
        max={100}
        onLive={(shadow) => live({ shadow })}
        onCommit={(shadow) => set("Shadow", { shadow })}
      />
    </Fold>
  );
}

const START: Chroma = { color: "#00b140", reach: 35, soft: 15 };
type Dropper = new () => { open: () => Promise<{ sRGBHex: string }> };

export function GreenScreen({
  session,
  clip,
  live,
  set,
}: Edit & { session: Session; clip: Footage }) {
  const { chroma } = clip;
  const to = (props: Partial<Chroma>) => ({ chroma: { ...START, ...chroma, ...props } });
  const Dropper =
    "EyeDropper" in window ? (window as unknown as { EyeDropper: Dropper }).EyeDropper : null;
  return (
    <Fold title="Green screen" set={!!chroma}>
      <label className="flex h-7 items-center gap-2 px-2 text-xs">
        <input
          type="checkbox"
          checked={!!chroma}
          onChange={(e) =>
            set("Green screen", {
              chroma: e.target.checked
                ? { ...START, color: cornerColour(session, clip) }
                : (null as never),
            })
          }
          className="size-3.5 accent-(--brand)"
        />
        Take one colour away
      </label>
      {chroma && (
        <>
          <div className="flex items-center gap-1 [&>label]:flex-1">
            <ColorRow
              label="Colour to take away"
              value={chroma.color}
              onLive={(color) => live(to({ color }))}
              onCommit={(color) => set("Green screen", to({ color }))}
            />
            {Dropper && (
              <button
                type="button"
                aria-label="Pick the colour from the screen"
                title="Pick the colour from the screen"
                onClick={() =>
                  void new Dropper().open().then(
                    (c) => set("Green screen", to({ color: c.sRGBHex })),
                    // closed without a pick
                    () => {},
                  )
                }
                className={iconBtn}
              >
                <Pipette size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
              </button>
            )}
          </div>
          <Slider
            label="Reach"
            value={chroma.reach}
            max={100}
            onLive={(reach) => live(to({ reach }))}
            onCommit={(reach) => set("Reach", to({ reach }))}
          />
          <Slider
            label="Softness"
            value={chroma.soft}
            max={100}
            onLive={(soft) => live(to({ soft }))}
            onCommit={(soft) => set("Softness", to({ soft }))}
          />
        </>
      )}
    </Fold>
  );
}

// a screen nearly always reaches the top corners of the picture
function cornerColour({ thumbs, tl }: Session, c: Footage) {
  const { fps } = tl.store.project;
  const p = c.type === "video" ? thumbs.video(c.asset, c.in / fps, 1) : thumbs.image(c.asset);
  if (!p) return START.color;
  const ctx = new OffscreenCanvas(2, 1).getContext("2d")!;
  const side = p.height / 12;
  ctx.drawImage(p, side / 2, side / 2, side, side, 0, 0, 1, 1);
  ctx.drawImage(p, p.width - side * 1.5, side / 2, side, side, 1, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 2, 1).data;
  const at = [0, 1, 2].map((i) => Math.round((d[i]! + d[i + 4]!) / 2));
  return `#${at.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
