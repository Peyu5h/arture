import type { Layer } from "@arture/ai-client/chart";
import { applyOps } from "@arture/engine";
import { openDoc } from "@/editor/doc";
import { localDocs } from "@/lib/local-docs";
import type { Picture } from "./draw";

const EDGE = 60;

// a new design with the chart on it as one group of shapes and words
export async function toDesign({ layers, w, h }: Picture, title: string): Promise<string> {
  const [pw, ph] = [Math.round(w + EDGE * 2), Math.round(h + EDGE * 2)];
  const doc = localDocs.create(pw, ph, title || "Chart");
  localDocs.update(doc.id, { blank: undefined });
  const open = await openDoc(doc.id, { w: pw, h: ph });
  const child = ({ text, props, ...l }: Layer, i: number) => ({
    op: "create",
    id: `tmp_${i}`,
    parentId: "tmp_chart",
    ...l,
    ...(text !== undefined && { text }),
    props: { name: l.name, ...props },
  });
  const ops: object[] = [
    {
      op: "create",
      id: "tmp_chart",
      type: "group",
      parentId: open.pageId,
      props: { name: "Chart", x: EDGE, y: EDGE, w, h },
    },
    ...layers.map(child),
  ];
  const ids: Record<string, string> = {};
  const errors = [];
  for (let i = 0; i < ops.length; i += 60)
    errors.push(
      ...applyOps(open.engine, { label: "Chart", ops: ops.slice(i, i + 60) }, { ids }).errors,
    );
  open.close();
  if (errors.length) {
    localDocs.remove(doc.id);
    throw new Error("The chart could not be drawn on a page.");
  }
  return doc.id;
}
