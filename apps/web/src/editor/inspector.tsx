"use client";

import type { Engine } from "@arture/engine";
import type { Node } from "@arture/schema";
import { DesignCheck } from "./design-check";
import { FillControl } from "./fill";
import { FinishProps, isRendered } from "./finish-props";
import { Framing, ImageProps } from "./image-props";
import { Blur, editing, Look } from "./look-props";
import { nameOf } from "./name-of";
import { PageProps } from "./page-props";
import { Geometry, More, Section } from "./panel-parts";
import { SeveralProps } from "./several-props";
import { Border, Turn } from "./shape-props";
import { TextProps, Words } from "./text/text-props";
import type { UiState, Viewport } from "./viewport";

const selected = (engine: Engine, ui: UiState) =>
  ui.selection.map((id) => engine.store.get(id)).filter((n): n is Node => !!n);

export function titleOf(engine: Engine, ui: UiState) {
  const [n, ...more] = selected(engine, ui);
  if (more.length) return `${more.length + 1} layers`;
  return n ? nameOf(n) : "Page";
}

// what fits the selection, the most used first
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
  const nodes = selected(engine, ui);
  const page = engine.store.get(pageId);
  const n = nodes[0];
  if (nodes.length > 1)
    return <SeveralProps nodes={nodes} engine={engine} pageId={pageId} vp={vp} />;
  if (!n)
    return page?.type === "page" ? (
      <PageProps page={page} engine={engine} vp={vp} edit={editing(vp, pageId)} />
    ) : null;
  const edit = editing(vp, n.id);
  const fill = "fills" in n && n.fills[0]?.t !== "image" ? n.fills[0] : undefined;
  return (
    <>
      {n.type === "image" && isRendered(n) && <FinishProps key={n.id} n={n} edit={edit} />}
      {n.type === "image" && <ImageProps key={n.id} n={n} onCommit={edit.set} />}
      {n.type === "text" && (
        <Section title="Text">
          <TextProps n={n} vp={vp} edit={edit} />
        </Section>
      )}
      {"fills" in n && (
        <Section title="Fill">
          <FillControl
            value={fill}
            typeLabel="Fill type"
            colourLabel="Fill colour"
            onMove={(p) => edit.show({ fills: [p] })}
            onChange={(label, p) => edit.set(label, { fills: [p] })}
          />
        </Section>
      )}
      {(n.type === "rect" || n.type === "ellipse" || n.type === "frame") && (
        <Section title="Border">
          <Border n={n} edit={edit} />
        </Section>
      )}
      <Section title="Look">
        <Look n={n} edit={edit} />
      </Section>
      <DesignCheck engine={engine} pageId={pageId} of={n.id} />
      <More>
        {n.type === "image" && (
          <Section title="Crop">
            <Framing n={n} onCommit={edit.set} />
          </Section>
        )}
        {n.type === "text" && (
          <Section title="Words">
            <Words n={n} vp={vp} edit={edit} />
          </Section>
        )}
        <Section title="Position">
          <Geometry node={n} onCommit={(p) => edit.set("Edit", p)} />
          <Turn n={n} onCommit={(p) => edit.set("Edit", p)} />
          <Blur n={n} edit={edit} />
        </Section>
      </More>
    </>
  );
}
