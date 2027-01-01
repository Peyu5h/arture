import { DESIGN, DESIGNS, type DesignId, type Look, type Resume, SWATCHES } from "@arture/resume";
import { cn, SegmentedControl } from "@arture/ui";
import { type ReactNode, useDeferredValue } from "react";
import { Sheet } from "../page/sheet";
import { useLaid } from "../page/use-laid";
import type { ResumeSession } from "../session";
import { useSession } from "../use-session";

const SIZES = [
  { value: "0.92", label: "Small" },
  { value: "1", label: "Normal" },
  { value: "1.08", label: "Large" },
] as const;
const AIRS = [
  { value: "0.75", label: "Tight" },
  { value: "1", label: "Normal" },
  { value: "1.3", label: "Open" },
] as const;
const PAPERS = [
  { value: "a4", label: "A4" },
  { value: "letter", label: "Letter" },
] as const;

const Line = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="flex min-h-9 items-center justify-between gap-3 text-sm">
    <span>{name}</span>
    {children}
  </div>
);

// how it looks. the words stay as they are, whatever is chosen
export function DesignPanel({ s }: { s: ResumeSession }) {
  useSession(s);
  const r = s.cv.value;
  const later = useDeferredValue(r);
  const { look } = r;
  const set = (patch: Partial<Look>, as?: string) => s.cv.setLook(patch, as);
  const color = look.color ?? DESIGN[look.design].color;
  return (
    <div className="p-3">
      <ul className="grid grid-cols-2 gap-3">
        {DESIGNS.map((id) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={look.design === id}
              onClick={() => set({ design: id, color: null })}
              className="group block w-full rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-3"
            >
              <Small r={later} design={id} on={look.design === id} />
              <span className="mt-1.5 block font-medium text-sm">{DESIGN[id].name}</span>
              <span className="block text-fg-muted text-xs leading-4">{DESIGN[id].note}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-5 space-y-1 border-border border-t pt-3">
        <Line name="Colour">
          <span className="flex flex-wrap justify-end gap-1">
            {SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Colour ${c}`}
                aria-pressed={color === c}
                onClick={() => set({ color: c })}
                style={{ background: c }}
                className={cn(
                  "size-5 rounded-full ring-1 ring-border focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
                  color === c && "outline-2 outline-fg outline-offset-2",
                )}
              />
            ))}
            <input
              type="color"
              aria-label="Another colour"
              title="Another colour"
              value={color}
              onChange={(e) => set({ color: e.target.value }, "color")}
              className="size-5 cursor-pointer appearance-none overflow-hidden rounded-full border border-border bg-[conic-gradient(red,yellow,lime,aqua,blue,magenta,red)] [&::-webkit-color-swatch-wrapper]:opacity-0"
            />
          </span>
        </Line>
        <Line name="Letters">
          <SegmentedControl
            label="Size of the letters"
            items={SIZES}
            value={SIZES.find((x) => Number(x.value) === look.size)?.value}
            onChange={(v) => set({ size: Number(v) })}
          />
        </Line>
        <Line name="Space">
          <SegmentedControl
            label="Space between things"
            items={AIRS}
            value={AIRS.find((x) => Number(x.value) === look.air)?.value}
            onChange={(v) => set({ air: Number(v) })}
          />
        </Line>
        <Line name="Paper">
          <SegmentedControl
            label="Paper"
            items={PAPERS}
            value={look.paper}
            onChange={(paper) => set({ paper })}
          />
        </Line>
        <label className="flex min-h-9 items-center justify-between gap-3 text-sm">
          <span>
            Fill one page
            <span className="block text-fg-muted text-xs">Tightens or spreads it to fit</span>
          </span>
          <input
            type="checkbox"
            checked={look.onePage}
            onChange={(e) => set({ onePage: e.target.checked })}
            className="size-4 accent-fg"
          />
        </label>
      </div>
    </div>
  );
}

function Small({ r, design, on }: { r: Resume; design: DesignId; on: boolean }) {
  const laid = useLaid(r, design);
  const look = cn(
    "w-full rounded-xs ring-1 ring-border group-hover:ring-fg",
    on && "ring-2 ring-fg",
  );
  return laid ? (
    <Sheet laid={laid} page={0} className={look} />
  ) : (
    <div className={cn("aspect-[210/297] bg-white", look)} />
  );
}
