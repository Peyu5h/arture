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

export function PaintOptions({ s }: { s: Session }) {
  const { tool, brush, wand, run } = s;
  const tip = PAINTS.has(tool);
  const bar = (label: string, key: keyof typeof brush, min: number, max: number) => (
    <div className="ml-1.5 w-56">
      <Slider
        label={label}
        min={min}
        max={max}
        value={brush[key]}
        onMove={(v) => s.setBrush({ [key]: v })}
        onChange={(v) => s.setBrush({ [key]: v })}
      />
    </div>
  );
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
      {tool === "bucket" && (
        <div className="ml-1.5 w-56">
          <Slider
            label="Tolerance"
            min={0}
            max={200}
            value={wand.tolerance}
            onChange={(tolerance) => s.set("wand", { ...wand, tolerance })}
          />
        </div>
      )}
      {tool === "bucket" && (
        <SegmentedControl
          label="What is filled"
          items={[
            { value: "touching", label: "What touches" },
            { value: "all", label: "Everywhere" },
          ]}
          value={wand.touching ? "touching" : "all"}
          onChange={(v) => s.set("wand", { ...wand, touching: v === "touching" })}
        />
      )}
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
      {tip && bar("Size", "size", 1, 800)}
      {tip && bar("Hardness", "hardness", 0, 100)}
      {tool !== "heal" && bar(tool === "retouch" ? "Strength" : "Opacity", "opacity", 1, 100)}
      {s.side === "mask" && <span className="px-1 text-fg-muted">On the mask</span>}
    </>
  );
}
