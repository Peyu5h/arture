import type { Asset } from "@arture/video";
import { fetchClip, fileFor } from "@/lib/stock-clips";
import type { Clip } from "@/server/clips-schema";
import type { Photo } from "@/server/photos-schema";
import { read } from "./add-media";
import type { Session } from "./session";

export const FROM = { pexels: "Pexels", pixabay: "Pixabay", unsplash: "Unsplash" } as const;

export const shapeOf = ({ w, h }: { w: number; h: number }) =>
  w / h > 1.15 ? "wide" : w / h < 0.87 ? "tall" : "square";

const named = (alt: string, or: string) => {
  const words = alt.split(",").slice(0, 2).join(" ").replace(/\s+/g, " ").trim();
  return `${words[0]?.toUpperCase() ?? ""}${words.slice(1, 48)}`.trim() || or;
};
export const titleOf = (c: Clip) => named(c.alt, `Video ${c.id}`);

// a stock photo or clip as a file with a name and who made it
export interface StockFile {
  name: string;
  type: string;
  credit: NonNullable<Asset["credit"]>;
  get: () => Promise<Blob>;
}

export const clipFile = (c: Clip, frame: { w: number; h: number }): StockFile => ({
  name: `${titleOf(c)}.mp4`,
  type: "video/mp4",
  credit: { name: c.author, url: c.page, from: FROM[c.provider] },
  get: () => fetchClip(fileFor(c.files, frame).url),
});

// large enough for a full hd frame, where the size can be asked for
const large = (url: string) =>
  url.replace(/([?&]w=)1080\b/, "$12160").replace("h=650&w=940", "h=960&w=960");

export const photoFile = (p: Photo): StockFile => ({
  name: `${named(p.alt, `Photo by ${p.author}`)}.jpg`,
  type: "image/jpeg",
  credit: { name: p.author, url: p.authorUrl, from: FROM[p.provider] },
  async get() {
    if (p.track)
      void fetch("/api/clips/used", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ track: p.track }),
      }).catch(() => {});
    const got = await fetch(large(p.full));
    if (!got.ok) throw new Error(`photo ${got.status}`);
    return got.blob();
  },
});

// brings one onto this device. it is in the project once the ops are applied
export async function fetchStock(session: Session, file: StockFile) {
  session.importing.add(file.name);
  session.changed();
  try {
    const own = new File([await file.get()], file.name, { type: file.type });
    return await read(session, own, { credit: file.credit });
  } catch {
    return { ok: false as const, error: "It could not be fetched. Check your connection." };
  } finally {
    session.importing.delete(file.name);
    session.changed();
  }
}
