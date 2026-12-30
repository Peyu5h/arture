import { type How, refined } from "@arture/photo";
import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
} from "@arture/ui";
import {
  Circle,
  Square,
  SquareDashed,
  SquaresExclude,
  SquaresIntersect,
  SquaresSubtract,
  SquaresUnite,
} from "lucide-react";
import { useState } from "react";
import { keyLabel } from "@/editor/key-label";
import { Slider } from "@/editor/slider";
import { command } from "../commands";
import { can } from "../commands/command";
import type { Session } from "../session";
import { Alike, Tip } from "./paint";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const HOWS: { value: How; label: string; icon: React.ReactNode }[] = [
  { value: "new", label: "A new selection", icon: <SquareDashed {...ic} /> },
  { value: "add", label: "Add to it", icon: <SquaresUnite {...ic} /> },
  { value: "subtract", label: "Take away from it", icon: <SquaresSubtract {...ic} /> },
  { value: "intersect", label: "Only where both are", icon: <SquaresIntersect {...ic} /> },
];
const WITH = ["mask", "lift", "cut", "", "fill", "clear", "", "others", "choose-layer", "none"];

export function ChooseOptions({ s }: { s: Session }) {
  const { tool } = s;
  return (
    <>
      <SegmentedControl
        label="What it does to the selection"
        items={HOWS}
        value={s.how}
        onChange={(how) => s.set("how", how)}
      />
      {tool === "frame" && (
        <SegmentedControl
          label="Shape"
          items={[
            { value: "box", label: "Rectangle", icon: <Square {...ic} /> },
            { value: "round", label: "Ellipse", icon: <Circle {...ic} /> },
          ]}
          value={s.frame}
          onChange={(v) => s.set("frame", v)}
        />
      )}
      {tool === "lasso" && (
        <SegmentedControl
          label="Outline"
          items={[
            { value: "free", label: "Freehand" },
            { value: "corners", label: "Corner by corner" },
          ]}
          value={s.corners ? "corners" : "free"}
          onChange={(v) => s.set("corners", v === "corners")}
        />
      )}
      {tool === "sweep" && <Tip s={s} label="Size" of="size" min={1} max={800} />}
      {tool === "wand" && <Alike s={s} />}
      <span className="flex-1" />
      <Refine s={s} />
      <Menu>
        <MenuTrigger asChild>
          <Button disabled={s.photo.empty}>With the selection</Button>
        </MenuTrigger>
        <MenuContent align="end">
          {WITH.map((id, i) => {
            if (!id) return <MenuSeparator key={`${i.toString()}`} />;
            const c = command(id);
            return (
              <MenuItem
                key={id}
                disabled={!can(s, c)}
                shortcut={keyLabel(c.keys)}
                onSelect={() => c.run(s)}
              >
                {id === "mask" ? "Show only this, with a mask" : c.label}
              </MenuItem>
            );
          })}
        </MenuContent>
      </Menu>
    </>
  );
}

// the edge of the selection, worked out anew from how it was when this was opened
function Refine({ s }: { s: Session }) {
  const [from, setFrom] = useState(s.chosen);
  const [edge, setEdge] = useState({ grow: 0, feather: 0 });
  const set = (next: typeof edge) => {
    if (!from) return;
    setEdge(next);
    const k = from.w / s.photo.size.w;
    s.choose(refined(from, next.grow * k, next.feather * k), "refine");
  };
  return (
    <Popover
      onOpenChange={(open) => {
        if (!open) return;
        setFrom(s.chosen);
        setEdge({ grow: 0, feather: 0 });
      }}
    >
      <PopoverTrigger asChild>
        <Button disabled={!s.chosen}>
          <SquaresExclude {...ic} />
          Edge
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-1 p-3" aria-label="Edge of the selection">
        <Slider
          label="Grow or shrink"
          min={-100}
          max={100}
          value={edge.grow}
          onChange={(grow) => set({ ...edge, grow })}
        />
        <Slider
          label="Soften"
          min={0}
          max={200}
          value={edge.feather}
          onChange={(feather) => set({ ...edge, feather })}
        />
      </PopoverContent>
    </Popover>
  );
}
