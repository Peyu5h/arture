import type { Node } from "@arture/schema";
import { NumberField } from "@arture/ui";
import type { ReactNode } from "react";
import { PanelHead } from "@/components/frame/side";
import { FillControl } from "@/editor/fill";
import { editing, Look } from "@/editor/look-props";
import { nameOf } from "@/editor/name-of";
import { ColorRow, Geometry, Section } from "@/editor/panel-parts";
import { SeveralProps } from "@/editor/several-props";
import { Border, Turn } from "@/editor/shape-props";
import { Slider } from "@/editor/slider";
import { TextProps } from "@/editor/text/text-props";
import { EveryPanel } from "./every/panel";
import { colorOf, isNote } from "./note/note";
import type { PdfSession } from "./session";
import { HIDE } from "./tool/shapes";
import { ALL_TOOLS, hasInk, type InkTool } from "./tools";
import { useSession } from "./use-session";

const Note = ({ children }: { children: ReactNode }) => (
  <p className="text-fg-muted text-xs leading-relaxed">{children}</p>
);

export function PropsPanel({ s, head = true }: { s: PdfSession; head?: boolean }) {
  useSession(s);
  const { engine, vp, page } = s;
  const nodes = engine.selected.flatMap((id) => engine.store.get(id) ?? []);
  const [n, ...more] = nodes;
  const tool = ALL_TOOLS.find((t) => t.id === s.own);
  let title = "Page";
  let body: ReactNode = page && <PageProps key={page.id} s={s} />;
  if (vp && page && n) {
    title = more.length ? `${nodes.length} things` : isNote(n) ? "Note" : nameOf(n);
    body = more.length ? (
      <SeveralProps nodes={nodes} engine={engine} pageId={page.id} vp={vp} />
    ) : (
      <LayerProps key={n.id} s={s} n={n} />
    );
  } else if (tool) {
    title = tool.label;
    body = (
      <>
        {tool.hint && (
          <Section>
            <Note>{tool.hint}.</Note>
            {tool.id === "words" && (
              <Note>
                The line is written in the file's own letters where it has them. Lines do not flow
                into each other, and words in a scanned picture cannot be changed.
              </Note>
            )}
          </Section>
        )}
        {hasInk(tool.id) && <InkProps s={s} tool={tool.id} />}
      </>
    );
  }
  return (
    <>
      {head && <PanelHead title={title} />}
      {body}
    </>
  );
}

function PageProps({ s }: { s: PdfSession }) {
  const { w, h } = s.page!;
  const mm = (pt: number) => Math.round((pt / 72) * 254) / 10;
  return (
    <>
      <Section>
        <Note>
          {mm(w)} × {mm(h)} mm
        </Note>
      </Section>
      <EveryPanel s={s} />
    </>
  );
}

function InkProps({ s, tool }: { s: PdfSession; tool: InkTool }) {
  const { color, width } = s.inks[tool];
  return (
    <Section>
      <ColorRow label="Colour" value={color} onCommit={(c) => s.setInk(tool, { color: c })} />
      {width > 0 && (
        <Slider
          label="Thickness"
          min={0.5}
          max={20}
          step={0.5}
          value={width}
          onChange={(v) => s.setInk(tool, { width: v })}
        />
      )}
    </Section>
  );
}

const inkOf = (n: Node) => (n.type === "path" && !n.fills.length ? n.strokes[0] : undefined);

function LayerProps({ s, n }: { s: PdfSession; n: Node }) {
  const edit = editing(s.vp!, n.id);
  const place = (
    <Section title="Position">
      <Geometry node={n} onCommit={(p) => edit.set("Edit", p)} />
      {n.role !== HIDE && <Turn n={n} onCommit={(p) => edit.set("Edit", p)} />}
    </Section>
  );
  if (n.role === HIDE)
    return (
      <>
        <Section>
          <Note>
            When you save, this page becomes a picture with the box in it, so what is under it is
            not in the file any more. The other words of the page can still be searched and copied.
            Bookmarks and attached files are left out as well, since they may repeat it.
          </Note>
        </Section>
        {place}
      </>
    );
  if (isNote(n))
    return (
      <>
        <Section>
          <Note>
            It is saved as a comment, so other PDF readers show it. It is not printed and not in
            pictures of the page.
          </Note>
        </Section>
        <Section title="Look">
          <ColorRow
            label="Colour"
            value={colorOf(n)}
            onCommit={(color) => edit.set("Colour", { fills: [{ t: "solid", color }] })}
          />
        </Section>
      </>
    );
  const line = inkOf(n);
  const fill = "fills" in n && n.fills[0]?.t !== "image" ? n.fills[0] : undefined;
  return (
    <>
      {n.type === "text" && (
        <Section title="Text">
          <TextProps n={n} vp={s.vp!} edit={edit} />
        </Section>
      )}
      {line?.paint.t === "solid" && (
        <Section title="Line">
          <ColorRow
            label="Colour"
            value={line.paint.color}
            onCommit={(color) =>
              edit.set("Colour", { strokes: [{ ...line, paint: { t: "solid", color } }] })
            }
          />
          <NumberField
            label="W"
            value={line.width}
            min={0.25}
            onCommit={(width) => edit.set("Thickness", { strokes: [{ ...line, width }] })}
          />
        </Section>
      )}
      {"fills" in n && !line && (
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
      {(n.type === "rect" || n.type === "ellipse") && (
        <Section title="Border">
          <Border n={n} edit={edit} />
        </Section>
      )}
      <Section title="Look">
        <Look n={n} edit={edit} />
      </Section>
      {place}
    </>
  );
}
