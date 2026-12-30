import { cn, Tooltip } from "@arture/ui";
import type { Place } from "@arture/video";
import { keyLabel } from "@/editor/key-label";
import { iconBtn } from "@/editor/toolbar";
import { putAt } from "../clip-actions";
import { type Ctx, command } from "../commands";
import { Section } from "../controls";

const TOOLS = ["crop", "flip-x", "flip-y", "turn", "replace"];
// where a picture goes, drawn as the frame with the part it takes, in tenths
const PLACES: { place: Place; label: string; at: [number, number, number, number] }[] = [
  { place: "fit", label: "Fit", at: [0, 2, 10, 6] },
  { place: "left", label: "Left half", at: [0, 0, 5, 10] },
  { place: "top", label: "Top half", at: [0, 0, 10, 5] },
  { place: "top-left", label: "Top left corner", at: [1, 1, 4, 4] },
  { place: "top-right", label: "Top right corner", at: [5, 1, 4, 4] },
  { place: "fill", label: "Fill", at: [0, 0, 10, 10] },
  { place: "right", label: "Right half", at: [5, 0, 5, 10] },
  { place: "bottom", label: "Bottom half", at: [0, 5, 10, 5] },
  { place: "bottom-left", label: "Bottom left corner", at: [1, 5, 4, 4] },
  { place: "bottom-right", label: "Bottom right corner", at: [5, 5, 4, 4] },
];

export function Picture({ ctx }: { ctx: Ctx }) {
  const { project } = ctx.session.tl.store;
  const { w, h } = project;
  // the shape of the project, no larger than its button
  const k = Math.min(26 / w, 18 / h);
  const backdrop = command("backdrop");
  return (
    <Section title="Picture">
      <div className="grid grid-cols-5 gap-1">
        {TOOLS.map((id) => {
          const cmd = command(id);
          const Icon = cmd.icon!;
          return (
            <Tooltip key={id} label={cmd.label} keys={keyLabel(cmd.keys) ?? ""}>
              <button
                type="button"
                aria-label={cmd.label}
                onClick={() => cmd.run(ctx)}
                className={cn(iconBtn, "h-8 w-full bg-a-3")}
              >
                <Icon size={15} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
              </button>
            </Tooltip>
          );
        })}
      </div>
      <div className="grid grid-cols-5 gap-1">
        {PLACES.map(({ place, label, at: [x, y, wide, high] }) => (
          <button
            key={place}
            type="button"
            aria-label={label}
            title={label}
            onClick={() => putAt(ctx, place)}
            className={cn(iconBtn, "grid h-8 w-full place-items-center")}
          >
            <span
              className="relative rounded-[2px] outline-1 outline-border-control"
              style={{ width: Math.round(w * k), height: Math.round(h * k) }}
            >
              <span
                className="absolute rounded-[1px] bg-fg-muted"
                style={{
                  left: `${x * 10}%`,
                  top: `${y * 10}%`,
                  width: `${wide * 10}%`,
                  height: `${high * 10}%`,
                }}
              />
            </span>
          </button>
        ))}
      </div>
      <label className="flex h-7 items-center gap-2 px-2 text-xs">
        <input
          type="checkbox"
          checked={project.backdrop === "blur"}
          onChange={() => backdrop.run(ctx)}
          className="size-3.5 accent-(--brand)"
        />
        {backdrop.label}
      </label>
    </Section>
  );
}
