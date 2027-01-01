import { SegmentedControl } from "@arture/ui";
import { clock, type Project } from "@arture/video";
import { ColorRow, Field, Head, Section } from "../controls";
import type { Session } from "../session";
import { reshape, SHAPES } from "../shape";

export function ProjectProps({
  session,
  project: p,
  end,
}: {
  session: Session;
  project: Project;
  end: number;
}) {
  const shape = SHAPES.find((s) => Math.abs(s.w / s.h - p.w / p.h) < 0.01);
  const set = (label: string, props: Partial<Project>) =>
    session.apply(label, [{ op: "project", props }]);
  return (
    <>
      <Head title="Project" />
      <Section>
        <Field label="Shape">
          <SegmentedControl
            label="Shape"
            items={SHAPES.map((s) => ({ value: s.value, label: s.value }))}
            value={shape?.value}
            onChange={(v) => void reshape(session, SHAPES.find((x) => x.value === v)!)}
            className="w-full [&>*]:flex-1"
          />
        </Field>
        <Field label="Background">
          <ColorRow
            label="Background"
            value={p.background}
            onLive={(background) => session.show({ project: { background } })}
            onCommit={(background) => set("Background", { background })}
          />
        </Field>
        <label className="flex h-7 items-center gap-2 px-2 text-xs">
          <input
            type="checkbox"
            checked={p.backdrop === "blur"}
            onChange={(e) => set("Backdrop", { backdrop: e.target.checked ? "blur" : "color" })}
            className="size-3.5 accent-(--brand)"
          />
          Fill bars with a blurred copy
        </label>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 pt-1 text-xs [&_dd]:text-right [&_dd]:tabular-nums [&_dt]:text-fg-muted">
          <dt>Size</dt>
          <dd>
            {p.w} × {p.h}
          </dd>
          <dt>Frame rate</dt>
          <dd>{p.fps} fps</dd>
          <dt>Length</dt>
          <dd>{clock(end / p.fps)}</dd>
        </dl>
      </Section>
    </>
  );
}
