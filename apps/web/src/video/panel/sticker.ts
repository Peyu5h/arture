import { type Entry, SHAPES } from "@arture/assets";
import { toast } from "@arture/ui";
import type { TimelineOpInput } from "@arture/video";
import { rowsFor } from "@arture/video/library";
import { fileUrl, loadChunk, loadLibrary } from "@/editor/insert/library";
import { type Drop, read } from "../add-media";
import type { Session } from "../session";
import { put } from "./put";

export const STICKER_SECONDS = 3;
// enough for one that fills the height of a full hd frame and more
const SHARP = 1536;

// puts something from the library over the picture: one colour things as shapes, others as pictures
export async function addSticker(session: Session, e: Entry, to: Partial<Drop> = {}) {
  const { w, h, fps } = session.tl.store.project;
  const short = Math.min(w, h);
  const name = e.name.replaceAll("-", " ");
  const start = to.start ?? session.player.frame;
  const size = Math.round(short * (e.kind === "icon" ? 0.22 : 0.36));
  const drawn = await path(e, size);
  const ops: TimelineOpInput[] = [];
  let what: Pick<Extract<TimelineOpInput, { op: "add" }>, "type" | "props">;
  if (drawn) what = { type: "shape", props: { name, w: size, h: size, ...drawn } };
  else {
    const r = await read(session, await picture(e, name));
    if (!r.ok) return void toast(`${name} was not added`, { description: r.error });
    ops.push(...r.ops);
    const { w: iw, h: ih, id } = r.asset;
    // a picture at full size fills the frame
    const full = Math.min(w / iw, h / ih) * Math.max(iw, ih);
    what = { type: "image", props: { asset: id, scale: Math.round((size / full) * 1000) / 1000 } };
  }
  const at = to.at && { x: Math.round(to.at.x), y: Math.round(to.at.y) };
  const enter = { type: "pop", dur: Math.round(fps * 0.35) };
  const dur = STICKER_SECONDS * fps;
  // over the picture, in the row it was dropped on if it was on one
  const row = to.insert || !to.trackId ? rowsFor(session.tl, 1, start, dur) : null;
  ops.push(...(row?.ops ?? []), {
    op: "add",
    as: "tmp_sticker",
    ...what,
    start,
    dur,
    trackId: row?.ids[0] ?? to.trackId!,
    props: { ...what.props, ...at, enter, exit: { type: "fade", dur: Math.round(fps * 0.2) } },
  });
  put(session, `Add ${name}`, ops, start + enter.dur);
}

// its drawing as clip props, for what is one colour
async function path(e: Entry, size: number) {
  const color = "#ffffff";
  if (e.kind === "shape") {
    const s = SHAPES.find((x) => x.name === e.name)!;
    const look = s.stroke ? { stroke: { color, width: Math.round(size * 0.04) } } : { color };
    return { shape: "path", d: s.d, box: [100, 100], ...look, ...(s.evenodd && { evenodd: true }) };
  }
  const set = (await loadLibrary()).sets.get(e.set);
  const mono = e.chunk >= 0 && set ? (await loadChunk(e.set, e.chunk))[e.name] : undefined;
  if (!mono || !set) return null;
  const [mode, d, width, evenodd] = mono;
  const look = mode === "f" ? { color } : { stroke: { color, width: (width / set.vb) * size } };
  return { shape: "path", d, box: [set.vb, set.vb], ...look, ...(evenodd && { evenodd: true }) };
}

async function picture(e: Entry, name: string) {
  const file = await fetch(fileUrl(e));
  if (e.photo) return new File([await file.blob()], `${name}.webp`, { type: "image/webp" });
  const svg = await file.text();
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
  const [, , vw, vh] = (doc.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  const [w, h] = [
    vw || Number(doc.getAttribute("width")) || 1,
    vh || Number(doc.getAttribute("height")) || 1,
  ];
  const k = SHARP / Math.max(w, h);
  doc.setAttribute("width", String(w * k));
  doc.setAttribute("height", String(h * k));
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(doc)], { type: "image/svg+xml" }),
  );
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width: Math.round(w * k), height: Math.round(h * k) });
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
    return new File([blob!], `${name}.png`, { type: "image/png" });
  } finally {
    URL.revokeObjectURL(url);
  }
}
