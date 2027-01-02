import { type Drawing, shapeHint } from "@arture/ai-client";
import { choose, type Entry, entries } from "@arture/assets";
import { fileUrl, loadChunk, loadLibrary } from "@/editor/insert/library";
import { boxFor } from "@/editor/insert/ops";
import { relatedTo } from "./related";

const SHAPES = entries({ v: 1, sets: [], items: [] });
// drawings the agent has been told of, under the names it places them by
const shown = new Map<string, { id: string; art: Drawing }>();
export const drawingOf = (name: string) => shown.get(name)?.art;

async function drawing(e: Entry, vb: number): Promise<Drawing> {
  if (e.style === "color") return { asset: fileUrl(e), from: e.from };
  const [mode, d, width, evenodd, w = vb, h = vb] = (await loadChunk(e.set, e.chunk))[e.name]!;
  return { d, box: [w, h], evenodd: evenodd === 1, stroke: mode === "s" ? width : 0 };
}

// library drawings for an idea, best first, each with where it goes, the size it takes on this
// page and its colours. by meaning as well as by name; plain shapes when the library is away
export async function findDrawings(query: string, page: { w: number; h: number }, limit = 8) {
  const [related, lib] = await Promise.all([relatedTo(query), loadLibrary().catch(() => null)]);
  const chosen = choose(lib?.all ?? SHAPES, query, { related, limit });
  const found = await Promise.all(
    chosen.map(async (e) => {
      if (e.kind === "shape") return shapeHint(e.name);
      const art = await drawing(e, lib!.sets.get(e.set)!.vb).catch(() => null);
      if (!art) return null;
      const plain = e.name.replaceAll("-", " ");
      const other = shown.get(plain);
      const taken = SHAPES.some((s) => s.name === plain) || (other && other.id !== e.id);
      const name = taken ? e.id : plain;
      shown.set(name, { id: e.id, art });
      const { x, y, w, h } = boxFor(e, page, { x: 0, y: 0 });
      // the ones with a place of their own say where; the rest go where the design needs them
      const placed = /^(corner|border|frame|background)/.test(e.use);
      return {
        name,
        use: e.use,
        size: [w, h],
        ...(placed && { at: [x, y] }),
        // ink at full strength would drown the words over it
        ...(e.use === "background texture" && "d" in art && { opacity: 0.12 }),
        colours: e.style === "color" && !e.from ? e.colours : ("any" as const),
      };
    }),
  );
  return found.filter((f) => f !== null);
}
