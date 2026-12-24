"use client";

import { type Engine, replaceText } from "@arture/engine";
import type { Node } from "@arture/schema";
import { NumberField } from "@arture/ui";
import { Brand } from "./brand";
import { DesignCheck } from "./design-check";
import { Effects } from "./effects";
import { FillControl } from "./fill";
import { ImageProps } from "./image-props";
import { Pairings } from "./pairings";
import { Palettes } from "./palettes";
import { Border, Shape } from "./shape-props";
import { Slider } from "./slider";
import { curved, fitText, oneLine } from "./text/fit";
import type { UiState, Viewport } from "./viewport";

type Props = { engine: Engine; pageId: string; vp: Viewport; ui: UiState };

// the design check stays below whatever is selected, so fixing an issue keeps the list in view
export function Inspector(props: Props) {
  return (
    <>
      <Selected {...props} />
      <DesignCheck engine={props.engine} pageId={props.pageId} />
    </>
  );
}

function Selected({ engine, pageId, vp, ui }: Props) {
  const nodes = ui.selection.map((id) => engine.store.get(id)).filter((n): n is Node => !!n);
  const page = engine.store.get(pageId);
  const update = (id: string, props: Record<string, unknown>) =>
    vp.apply("Edit", [{ op: "update", id, props }]);

  if (nodes.length === 0 && page?.type === "page") {
    return (
      <>
        <Section title="Page">
          <Geometry node={page} onCommit={(p) => update(page.id, p)} sizeOnly />
          <FillControl
            value={
              typeof page.background === "string"
                ? { t: "solid", color: page.background }
                : page.background
            }
            typeLabel="Background type"
            colourLabel="Background"
            onChange={(_, p) => update(page.id, { background: p.t === "solid" ? p.color : p })}
          />
        </Section>
        <Section title="Brand">
          <Brand engine={engine} pageId={pageId} vp={vp} />
        </Section>
        <Section title="Colours">
          <Palettes engine={engine} pageId={pageId} vp={vp} />
        </Section>
        <Section title="Fonts">
          <Pairings engine={engine} pageId={pageId} vp={vp} />
        </Section>
      </>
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
  return (
    <>
      <Section title={n.name ?? label(n.type)}>
        <Geometry node={n} onCommit={(p) => update(n.id, p)} />
        <Shape n={n} onCommit={(p) => update(n.id, p)} />
      </Section>
      {n.type === "text" && (
        <Section title="Text">
          <textarea
            aria-label="Text content"
            defaultValue={n.runs.map((r) => r.text).join("")}
            key={n.id + ui.version}
            onBlur={(e) => {
              const runs = replaceText(n.runs, e.target.value);
              vp.apply("Edit text", [
                { op: "update", id: n.id, props: { runs, ...fitText(n, runs) } },
              ]);
            }}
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
          {oneLine(n) && (
            <Slider
              label="Curve"
              min={-360}
              max={360}
              step={5}
              value={n.curve ?? 0}
              onChange={(v) => vp.apply("Curve", [{ op: "update", id: n.id, props: curved(n, v) }])}
            />
          )}
        </Section>
      )}
      {n.type === "image" && (
        <Section title="Image">
          <ImageProps
            n={n}
            onCommit={(label, props) => vp.apply(label, [{ op: "update", id: n.id, props }])}
          />
        </Section>
      )}
      <Effects node={n} vp={vp}>
        {(n.type === "rect" || n.type === "ellipse" || n.type === "frame") && (
          <Section title="Border">
            <Border
              n={n}
              onCommit={(p) => update(n.id, p)}
              colorRow={(value, onPick) => (
                <ColorRow label="Border colour" value={value} onCommit={onPick} />
              )}
            />
          </Section>
        )}
      </Effects>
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
