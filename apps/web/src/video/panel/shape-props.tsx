import { NumberField } from "@arture/ui";
import type { ClipOf } from "@arture/video";
import { ColorRow, Section } from "../controls";
import type { Edit } from "../inspector/edit";

export function ShapeProps({ clip, live, set }: Edit & { clip: ClipOf<"shape"> }) {
  const { color, stroke } = clip;
  return (
    <Section title="Colour">
      {color && (
        <ColorRow
          label="Colour"
          value={color}
          onLive={(c) => live({ color: c })}
          onCommit={(c) => set("Colour", { color: c })}
        />
      )}
      {stroke && (
        <div className="flex items-center">
          <ColorRow
            label="Line colour"
            value={stroke.color}
            onLive={(c) => live({ stroke: { ...stroke, color: c } })}
            onCommit={(c) => set("Colour", { stroke: { ...stroke, color: c } })}
          />
          <NumberField
            label="Line width"
            value={Math.round(stroke.width * 10) / 10}
            min={0.5}
            max={400}
            className="ml-auto w-16"
            onCommit={(width) => set("Line width", { stroke: { ...stroke, width } })}
          />
        </div>
      )}
    </Section>
  );
}
