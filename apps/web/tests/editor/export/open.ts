import type { DocStore } from "@arture/engine";
import { Node } from "@arture/schema";
import { strFromU8, unzipSync } from "fflate";
import { pptxFile } from "@/editor/export/pptx";
import type { Picture, Tools } from "@/editor/export/pptx-pictures";

export const PX = 9525;
export const RED = [{ t: "solid", color: "#ff0000" }];
export type Raw = Record<string, unknown>;
export const page = (id: string, w = 1920, h = 1080, more: Raw = {}) => ({
  ...Node.parse({ id, type: "page", parentId: null, index: id, x: 0, y: 0, w, h }),
  ...more,
});
export const node = (id: string, type: string, parentId: string, props: Raw) =>
  Node.parse({ id, type, parentId, index: id, name: id, x: 0, y: 0, w: 100, h: 100, ...props });
export const run = (text: string, more: Raw = {}) => ({
  text,
  font: "Inter",
  weight: 400,
  size: 40,
  color: "#112233",
  ...more,
});

function storeOf(nodes: unknown[]) {
  const all = nodes as Node[];
  const kids = (id: string) => all.filter((n) => n.parentId === id).map((n) => n.id);
  const get = (id: string) => all.find((n) => n.id === id);
  const descendants = (id: string): string[] => kids(id).flatMap((k) => [k, ...descendants(k)]);
  const absolute = (id: string) => {
    let [x, y, cur] = [0, 0, get(id)];
    for (; cur && cur.type !== "page"; cur = get(cur.parentId!)) [x, y] = [x + cur.x, y + cur.y];
    return { x, y, page: cur };
  };
  return { get, childIds: kids, descendants, absolute } as unknown as DocStore;
}

// every letter is half as wide as it is tall, 0.9 above the line and 0.25 below it
const ctx = {
  font: "",
  letterSpacing: "0px",
  measureText(s: string) {
    const size = Number(/([\d.]+)px/.exec(this.font)?.[1]);
    return {
      width: s.length * (size / 2 + Number.parseFloat(this.letterSpacing)),
      fontBoundingBoxAscent: size * 0.9,
      fontBoundingBoxDescent: size * 0.25,
    };
  },
};
const picture = (): Picture => ({ bytes: new Uint8Array([1, 2, 3]), type: "png" });
const photo = picture();
const tools: Tools = {
  measure: ctx as unknown as CanvasRenderingContext2D,
  descent: (r) => r.size * 0.25,
  weights: async (r) => (r.font === "Anton" ? [400, 400] : [100, 900]),
  photo: async (n) => (n.asset === "gone" ? null : { picture: photo, w: 400, h: 200 }),
  layer: async (_, frame) => ({
    picture: picture(),
    box: frame ? { x: 1, y: 2, w: 3, h: 4 } : { x: -10, y: -10, w: 120, h: 120 },
  }),
  mixed: async () => ({ picture: picture(), box: { x: 200, y: 300, w: 50, h: 60 } }),
  fills: (n) => (n.name === "odd" ? null : n.name === "apart" ? "apart" : "whole"),
};

export async function open(...nodes: unknown[]) {
  const pages = (nodes as Node[]).filter((n) => n.type === "page").map((n) => n.id);
  const zip = unzipSync(await pptxFile(storeOf(nodes), pages, "Q&A", tools));
  const file = (name: string) => strFromU8(zip[name]!);
  return { zip, file, slide: file("ppt/slides/slide1.xml") };
}
export const off = (x: number, y: number, w: number, h: number) =>
  `<a:off x="${Math.round(x * PX)}" y="${Math.round(y * PX)}"/><a:ext cx="${Math.round(w * PX)}" cy="${Math.round(h * PX)}"/>`;
