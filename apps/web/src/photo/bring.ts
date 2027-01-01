import { add, swap } from "@arture/photo";
import { toast } from "@arture/ui";
import { ensureFont } from "@/lib/font-catalogue";
import { localDocs } from "@/lib/local-docs";
import { keepPicture } from "./files";
import { isPsd } from "./psd/kind";
import type { Session } from "./session";

const LIST = new Intl.ListFormat("en");
type Bottom = Parameters<typeof add>[1];

// an empty photo gets its size and its lowest layer, which is not a step to take back
export function begin(s: Session, w: number, h: number, layer: Bottom) {
  const { photo } = s;
  photo.edit(() => {
    photo.size = { w, h };
    s.active = add(photo, layer);
  });
  photo.history.clear();
  s.camera.fit(photo.size);
  s.changed();
}

const fontsOf = (layers: readonly Bottom[]) =>
  new Set(
    layers.flatMap((l) =>
      l.type === "node" && l.node.type === "text" ? l.node.runs.map((r) => r.font) : [],
    ),
  );

// a ready picture of the library, for a photo with nothing in it yet; the letters come first,
// since words have no size without them
export async function beginReady(s: Session, id: string) {
  const { FILES } = await import("./starters");
  const made = Object.hasOwn(FILES, id) ? FILES[id] : undefined;
  if (!made || !s.photo.empty) return false;
  await Promise.all([...fontsOf(made.layers())].map(ensureFont));
  // something else may have been begun meanwhile
  if (!s.photo.empty) return false;
  const [ground, ...others] = made.layers();
  begin(s, ...made.size, ground!);
  s.photo.edit(() => {
    for (const l of others) add(s.photo, l);
  });
  s.photo.history.clear();
  s.pick(null);
  return true;
}

// another picture in the place of this one, as large as it takes to fill it
export async function swapPicture(s: Session, id: string, file: File) {
  const p = await keepPicture(file);
  const l = s.photo.layer(id);
  if (typeof p === "string") toast("Could not open that file", { description: p });
  if (typeof p === "string" || l?.type !== "picture") return;
  const k = Math.max(l.w / p.w, l.h / p.h);
  const [w, h] = [p.w * k, p.h * k];
  swap(s.photo, id, p.asset, {
    x: l.x + (l.w - w) / 2,
    y: l.y + (l.h - h) / 2,
    w,
    h,
    size: [p.w, p.h],
  });
}

export const blankPicture = (s: Session, w: number, h: number) =>
  begin(s, w, h, { type: "fill", name: "Background", fill: "#ffffff", locked: true });

async function bringPsd(s: Session, file: File) {
  try {
    const { openPsd } = await import("./psd/open");
    const lost = await openPsd(s, file);
    if (lost.length)
      toast(`${file.name} is open, with some differences`, {
        description: `Not the same as before: ${LIST.format(lost)}.`,
        duration: 12_000,
      });
  } catch (e) {
    toast.error(`${file.name} could not be opened`, {
      description: e instanceof Error ? e.message : String(e),
    });
  }
}

// files picked, dropped or pasted: the first makes the picture, others lie on it as layers
export async function bring(s: Session, files: Iterable<File>) {
  for (const file of files) {
    if (isPsd(file)) {
      await bringPsd(s, file);
      continue;
    }
    const p = await keepPicture(file);
    if (typeof p === "string") {
      toast("Could not open that file", { description: p });
      continue;
    }
    const { asset, name, w, h } = p;
    const layer: Bottom = { type: "picture", name, asset, size: [w, h] };
    if (s.photo.empty) {
      begin(s, w, h, { ...layer, locked: true });
      localDocs.name(s.id, name);
      continue;
    }
    const to = s.photo.size;
    const k = Math.min(1, to.w / w, to.h / h);
    const box = { w: w * k, h: h * k, x: (to.w - w * k) / 2, y: (to.h - h * k) / 2 };
    s.pick(add(s.photo, { ...layer, ...box }));
  }
}
