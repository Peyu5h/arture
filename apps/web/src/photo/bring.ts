import { add } from "@arture/photo";
import { toast } from "@arture/ui";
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
