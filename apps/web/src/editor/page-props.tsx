"use client";

import type { Engine } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { Brand } from "./brand";
import { DesignCheck } from "./design-check";
import { FillControl } from "./fill";
import type { Edit } from "./look-props";
import { Pairings } from "./pairings";
import { Palettes } from "./palettes";
import { Geometry, More, Section } from "./panel-parts";
import type { Viewport } from "./viewport";

// with nothing selected: the page itself, and what changes all of it at once
export function PageProps({
  page,
  engine,
  vp,
  edit,
}: {
  page: NodeOf<"page">;
  engine: Engine;
  vp: Viewport;
  edit: Edit;
}) {
  const all = { engine, pageId: page.id, vp };
  const { background: bg } = page;
  return (
    <>
      <Section>
        <Geometry node={page} onCommit={(p) => edit.set("Page size", p)} sizeOnly />
        <FillControl
          value={typeof bg === "string" ? { t: "solid", color: bg } : bg}
          typeLabel="Background type"
          colourLabel="Background"
          onMove={(p) => edit.show({ background: p.t === "solid" ? p.color : p })}
          onChange={(_, p) => edit.set("Background", { background: p.t === "solid" ? p.color : p })}
        />
      </Section>
      <Section title="Colours and fonts">
        <Palettes {...all} />
        <Pairings {...all} />
      </Section>
      <DesignCheck engine={engine} pageId={page.id} />
      <More>
        <Section title="Brand">
          <Brand {...all} />
        </Section>
      </More>
    </>
  );
}
