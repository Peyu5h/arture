import { Button, Input, Popover, PopoverContent, PopoverTrigger } from "@arture/ui";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { ShapeGrid, ShapePicture, shapeOf } from "../node/shape-grid";
import type { Session } from "../session";

export function ShapeOptions({ s }: { s: Session }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const now = shapeOf(s.shape);
  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button>
            <ShapePicture s={now} />
            <span className="capitalize">{now.name}</span>
            <ChevronDown strokeWidth={1.5} aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 p-2" aria-label="Shapes">
          <Input
            aria-label="Search shapes"
            placeholder="Search shapes"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="mt-2 max-h-72 overflow-y-auto">
            <ShapeGrid
              q={q}
              value={s.shape}
              className="grid-cols-6"
              onPick={(name) => {
                s.set("shape", name);
                setOpen(false);
              }}
            />
          </div>
        </PopoverContent>
      </Popover>
      <span className="px-1 text-fg-muted">Drag on the picture to draw it.</span>
    </>
  );
}
