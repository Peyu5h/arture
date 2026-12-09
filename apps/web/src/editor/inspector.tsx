"use client";

import type { Engine } from "@arture/engine";
import type { Node } from "@arture/schema";
import { NumberField } from "@arture/ui";
import type { UiState, Viewport } from "./viewport";

export function Inspector({
  engine,
  pageId,
  vp,
  ui,
}: {
  engine: Engine;
  pageId: string;
  vp: Viewport;
  ui: UiState;
}) {
  const nodes = ui.selection.map((id) => engine.store.get(id)).filter((n): n is Node => !!n);
  const page = engine.store.get(pageId);
  const update = (id: string, props: Record<string, unknown>) =>
    vp.apply("Edit", [{ op: "update", id, props }]);

  if (nodes.length === 0 && page?.type === "page") {
    return (
      <Section title="Page">
        <Geometry node={page} onCommit={(p) => update(page.id, p)} sizeOnly />
        <ColorRow
          label="Background"
          value={page.background}
          onCommit={(c) => update(page.id, { background: c })}
        />
      </Section>
    );
  }
  if (nodes.length > 1) {
    return (
      <Section title={`${nodes.length} layers`}>
        <p className="text-fg-muted text-xs">Drag to move together, or press Delete.</p>
      </Section>
    );
  }
  const n = nodes[0];
  if (!n) return null;
  const fill = "fills" in n && n.fills[0]?.t === "solid" ? n.fills[0].color : undefined;
  return (
    <>
      <Section title={n.name ?? label(n.type)}>
        <Geometry node={n} onCommit={(p) => update(n.id, p)} />
      </Section>
      {fill && (
        <Section title="Fill">
          <ColorRow
            label="Colour"
            value={fill}
            onCommit={(c) => update(n.id, { fills: [{ t: "solid", color: c }] })}
          />
        </Section>
      )}
      {n.type === "text" && (
        <Section title="Text">
          <textarea
            aria-label="Text content"
            defaultValue={n.runs.map((r) => r.text).join("")}
            key={n.id + ui.version}
            onBlur={(e) => vp.apply("Edit text", [{ op: "text", id: n.id, text: e.target.value }])}
            className="min-h-16 w-full resize-y rounded-sm border border-border-strong bg-surface px-2 py-1.5 text-xs outline-none hover:border-border-control focus:border-ring"
          />
          <ColorRow
            label="Colour"
            value={n.runs[0]!.color}
            onCommit={(c) =>
              vp.apply("Text colour", [
                { op: "text", id: n.id, text: n.runs.map((r) => r.text).join(""), color: c },
              ])
            }
          />
        </Section>
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-border border-b p-3">
      <h2 className="mb-2 font-medium text-xs">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function Geometry({
  node,
  onCommit,
  sizeOnly,
}: {
  node: Node;
  onCommit: (p: Record<string, number>) => void;
  sizeOnly?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-1">
      {!sizeOnly && <NumberField label="X" value={node.x} onCommit={(x) => onCommit({ x })} />}
      {!sizeOnly && <NumberField label="Y" value={node.y} onCommit={(y) => onCommit({ y })} />}
      <NumberField label="W" value={node.w} min={1} onCommit={(w) => onCommit({ w })} />
      <NumberField label="H" value={node.h} min={1} onCommit={(h) => onCommit({ h })} />
    </div>
  );
}

function ColorRow({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: string;
  onCommit: (c: string) => void;
}) {
  return (
    <label className="relative flex h-7 items-center gap-2 rounded-sm px-2 hover:bg-surface-hover focus-within:ring-1 focus-within:ring-ring">
      <span
        aria-hidden
        className="size-4 rounded-xs border border-border-strong"
        style={{ background: value }}
      />
      <input
        type="color"
        value={value.slice(0, 7)}
        onChange={(e) => onCommit(e.target.value)}
        className="absolute inset-0 size-full cursor-default opacity-0"
        aria-label={label}
      />
      <span className="font-mono text-fg-muted text-xs uppercase">{value.slice(0, 7)}</span>
    </label>
  );
}

function label(type: string) {
  return type[0]!.toUpperCase() + type.slice(1);
}
