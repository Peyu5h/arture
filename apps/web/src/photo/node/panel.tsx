import { change, type LayerOf } from "@arture/photo";
import type { Node, NodeOf, Paint } from "@arture/schema";
import { FillControl } from "@/editor/fill";
import { Corners, editing, Shadow } from "@/editor/look-props";
import { Section } from "@/editor/panel-parts";
import { Border } from "@/editor/shape-props";
import { TextProps, Words } from "@/editor/text/text-props";
import type { Session } from "../session";
import { boardOf, type NodeLayer, nodeOf } from "./edit";

type Fill = Exclude<Paint, { t: "image" }>;

// the words or the shape of the chosen layer, with the settings a design has for them
export function NodePanel({ s, layer }: { s: Session; layer: NodeLayer }) {
  const board = boardOf(s, layer);
  const n = nodeOf(layer) as Node;
  const edit = editing(board, layer.id);
  if (n.type === "text") {
    const text = n as NodeOf<"text">;
    return (
      <Section title="Text">
        <TextProps n={text} vp={board} edit={edit} />
        <Words n={text} vp={board} edit={edit} />
        <Shadow n={n} edit={edit} />
      </Section>
    );
  }
  if (!("fills" in n) || !("strokes" in n)) return null;
  const [fill] = n.fills;
  return (
    <Section title="Shape">
      <FillControl
        value={fill?.t === "image" ? undefined : fill}
        typeLabel="Fill type"
        colourLabel="Fill colour"
        onMove={(f) => edit.show({ fills: [f] })}
        onChange={(label, f) => edit.set(label, { fills: [f] })}
      />
      <Border n={n} edit={edit} />
      <Corners n={n} edit={edit} />
      <Shadow n={n} edit={edit} />
    </Section>
  );
}

// one colour or a gradient over the whole picture
export function FillPanel({ s, layer }: { s: Session; layer: LayerOf<"fill"> }) {
  const { fill } = layer;
  const paint: Fill = typeof fill === "string" ? { t: "solid", color: fill } : fill;
  const plain = (f: Fill) => (f.t === "solid" ? f.color : f);
  return (
    <Section title="Fill">
      <FillControl
        value={paint}
        typeLabel="Fill type"
        colourLabel="Fill colour"
        onMove={(f) => s.try(layer.id, { fill: plain(f) })}
        onChange={(label, f) => {
          s.try(null);
          change(s.photo, layer.id, { fill: plain(f) }, label);
        }}
      />
    </Section>
  );
}
