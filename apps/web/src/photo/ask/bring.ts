import type { PhotoStep } from "@arture/ai-client/photo";
import type { Raster } from "@arture/photo";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";
import { searchPhotos } from "@/lib/stock";
import { photoFile } from "@/video/stock-file";
import { keepPicture } from "../files";
import { canRetouch, subject } from "../retouch";
import type { Session } from "../session";
import { wrong } from "./edit";

export type Brought = { asset: string; name: string; w: number; h: number };

async function photoOf(search: string): Promise<Brought> {
  const [found] = (await searchPhotos(search).catch(() => null))?.photos ?? [];
  if (!found) return wrong(`no photo of ${JSON.stringify(search)} was found`);
  const { name, type, get } = photoFile(found);
  const blob = await get().catch(() => wrong("the photo could not be fetched"));
  const kept = await keepPicture(new File([blob], name, { type }));
  return typeof kept === "string" ? wrong(kept) : kept;
}

export type Fetched = { photos: ReadonlyMap<PhotoStep, Brought>; subject: Raster | null };

async function subjectOf(s: Session) {
  const pictures = s.photo.layers.filter((l) => l.visible && canRetouch(l));
  const l = pictures.find((p) => p.id === s.active) ?? pictures[0];
  if (!l) return wrong("there is no picture that could have a subject");
  const r = await subject(s, l.id);
  return r.ok ? r.raster : wrong(r.error);
}

// what a batch needs from elsewhere, since nothing may come in between its edits
export async function fetched(s: Session, steps: readonly PhotoStep[]): Promise<Fetched> {
  const photos = new Map<PhotoStep, Brought>();
  const looks = steps.some((q) => "only" in q && q.only?.shape === "subject");
  await Promise.all(
    steps.map(async (q) => {
      if (q.do === "photo") photos.set(q, await photoOf(q.search));
      if (q.do !== "words") return;
      // letters have to be known to give them a box
      if (q.font && !(await ensureFont(q.font))) wrong(`there is no font "${q.font}"`);
      if (q.text) await ensureScripts([q.text]);
    }),
  );
  return { photos, subject: looks ? await subjectOf(s) : null };
}
