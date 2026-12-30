import {
  SegmentedControl,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@arture/ui";
import { Crosshair } from "lucide-react";
import { Slider } from "@/editor/slider";
import type { Session } from "../session";
import { PAINTS, RETOUCH, type Retouch } from "../tools";
import { Do, ic } from "./parts";

// one setting of the tip in hand
export function Tip({
  s,
  label,
  of,
  min,
  max,
}: {
  s: Session;
  label: string;
  of: keyof Session["brush"];
  min: number;
  max: number;
}) {
  const set = (v: number) => s.setBrush({ [of]: v });
  return (
    <div className="ml-1.5 w-56">
      <Slider label={label} min={min} max={max} value={s.brush[of]} onMove={set} onChange={set} />
    </div>
  );
}

// what counts as alike, for filling and for choosing
export function Alike({ s }: { s: Session }) {
  const { wand } = s;
  return (
    <>
      <div className="ml-1.5 w-56">
        <Slider
          label="Tolerance"
          min={0}
          max={200}
          value={wand.tolerance}
          onChange={(tolerance) => s.set("wand", { ...wand, tolerance })}
        />
      </div>
      <SegmentedControl
        label="Where"
        items={[
          { value: "touching", label: "What touches" },
          { value: "all", label: "Everywhere" },
        ]}
        value={wand.touching ? "touching" : "all"}
        onChange={(v) => s.set("wand", { ...wand, touching: v === "touching" })}
      />
    </>
  );
}

export function PaintOptions({ s }: { s: Session }) {
  const { tool, run } = s;
  const tip = PAINTS.has(tool);
  return (
    <>
      {tool === "retouch" && (
        <Select value={s.retouch} onValueChange={(v) => s.set("retouch", v as Retouch)}>
          <SelectTrigger aria-label="What it does" className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RETOUCH.map(([id, label]) => (
              <SelectItem key={id} value={id}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {tool === "clone" && (
        <Do
          label="Set the source"
          on={s.sourcing || !s.source}
          onClick={() => s.set("sourcing", !s.sourcing)}
        >
          <Crosshair {...ic} />
        </Do>
      )}
      {tool === "bucket" && <Alike s={s} />}
      {tool === "gradient" && (
        <>
          <SegmentedControl
            label="Shape"
            items={[
              { value: "line", label: "Straight" },
              { value: "round", label: "Round" },
            ]}
            value={run.round ? "round" : "line"}
            onChange={(v) => s.set("run", { ...run, round: v === "round" })}
          />
          <SegmentedControl
            label="Colours"
            items={[
              { value: "two", label: "Two colours" },
              { value: "fade", label: "Fades out" },
            ]}
            value={run.fades ? "fade" : "two"}
            onChange={(v) => s.set("run", { ...run, fades: v === "fade" })}
          />
        </>
      )}
      {tip && <Tip s={s} label="Size" of="size" min={1} max={800} />}
      {tip && <Tip s={s} label="Hardness" of="hardness" min={0} max={100} />}
      {tool !== "heal" && (
        <Tip
          s={s}
          label={tool === "retouch" ? "Strength" : "Opacity"}
          of="opacity"
          min={1}
          max={100}
        />
      )}
      {s.side === "mask" && <span className="px-1 text-fg-muted">On the mask</span>}
    </>
  );
}
