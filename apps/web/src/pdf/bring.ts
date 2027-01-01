import { toast } from "@arture/ui";
import { localDocs } from "@/lib/local-docs";
import { isImageFile } from "@/lib/store-file";
import { isPdf } from "@/video/handoff";
import { addPages } from "./pages";
import type { PdfSession } from "./session";
import { keepFile } from "./store";

const A4 = { w: 595, h: 842 };
const LARGEST = 300e6;
export const PICTURE = "pdf:";

const ask = (s: PdfSession, name: string, again: boolean) =>
  new Promise<string | null>((resolve) => {
    s.set("asking", {
      name,
      again,
      answer: (password) => {
        s.set("asking", null);
        resolve(password);
      },
    });
  });

// the file without protection, asking for its password as often as it takes; null when given up
async function opened(s: PdfSession, file: File) {
  const read = async () => new Uint8Array(await file.arrayBuffer());
  let free = await s.work.run("unlock", { bytes: await read() });
  for (let again = false; !free; again = true) {
    const password = await ask(s, file.name, again);
    if (password === null) return null;
    free = await s.work.run("unlock", { bytes: await read(), password });
  }
  return free;
}

async function bringPdf(s: PdfSession, file: File, after?: string) {
  const bytes = await opened(s, file);
  if (!bytes) return;
  const name = await keepFile(s.id, new Blob([bytes as BlobPart], { type: "application/pdf" }));
  const doc = await s.reader.file(name);
  const pages = await Promise.all(
    Array.from({ length: doc.numPages }, async (_, page) => {
      const { width, height } = (await doc.getPage(page + 1)).getViewport({ scale: 1 });
      const [w, h] = [Math.round(width * 100) / 100, Math.round(height * 100) / 100];
      return { w, h, source: { file: name, page, turn: 0 as const, gone: [], strings: 0 } };
    }),
  );
  return addPages(s, pages, after).at(-1);
}

export async function pictureOf(s: PdfSession, file: File) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new Error(`${file.name} could not be read as an image`);
  const { width, height } = bmp;
  bmp.close();
  const asset = PICTURE + (await keepFile(s.id, file));
  return { asset, width, height, name: file.name.replace(/\.\w+$/, "") || "Picture" };
}

// the picture as others will see it, whatever kind it came in and however the camera was held
async function jpegOf(file: File) {
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) throw new Error(`${file.name} could not be read as an image`);
  const canvas = new OffscreenCanvas(image.width, image.height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0);
  image.close();
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), w: canvas.width, h: canvas.height };
}

// a picture becomes a page as wide as the others. it is made a file of its own first, so it can be
// cropped, marked and read like any other page
async function bringPicture(s: PdfSession, file: File, after?: string) {
  const { bytes, ...size } = await jpegOf(file);
  const w = s.page?.w ?? A4.w;
  const page = { w, h: Math.round((size.h / size.w) * w) };
  const made = await s.work.run("write", {
    files: new Map(),
    sheets: [{ ...page, picture: { bytes, type: "jpg" } }],
    title: file.name,
  });
  return bringPdf(s, new File([made as BlobPart], file.name), after);
}

// adds the pages of these files after a page, or at the end, in the order of the files
export function bringPages(s: PdfSession, files: readonly File[], after?: string) {
  return s.during("Opening", async () => {
    const first = s.empty;
    let place = after;
    for (const file of files) {
      if (file.size > LARGEST) {
        toast(`${file.name} is too large`, { description: "Files up to 300 MB can be added." });
        continue;
      }
      const bring = isPdf(file) ? bringPdf : isImageFile(file) ? bringPicture : null;
      if (!bring) {
        toast(`${file.name} cannot be added`, { description: "PDF files and pictures can." });
        continue;
      }
      try {
        place = (await bring(s, file, place)) ?? place;
      } catch (e) {
        // the other files are still wanted
        console.warn(e);
        toast.error(`${file.name} could not be read`, { description: "It may be damaged." });
      }
    }
    if (!first || s.empty) return;
    // stepping back to nothing helps nobody
    s.engine.history.manager.clear();
    localDocs.name(s.id, files[0]!.name.replace(/\.\w+$/, ""));
    s.changed();
  });
}

// a form or an agreement of the library, for a file without pages
export async function beginReady(s: PdfSession, id: string) {
  const { FILES } = await import("./starters");
  const spec = Object.hasOwn(FILES, id) ? FILES[id] : undefined;
  if (!spec || !s.empty) return false;
  const bytes = await s.work.run("make", spec);
  await bringPages(s, [
    new File([bytes as BlobPart], `${spec.title}.pdf`, { type: "application/pdf" }),
  ]);
  return true;
}

export const blankPage = (s: PdfSession, after?: string) =>
  addPages(s, [{ w: s.page?.w ?? A4.w, h: s.page?.h ?? A4.h }], after);

type Spot = { clientX: number; clientY: number };
async function placePicture(s: PdfSession, file: File, at?: Spot) {
  const { vp, page } = s;
  if (!vp || !page) return;
  const { asset, name, width, height } = await pictureOf(s, file);
  const k = Math.min(1, (page.w * 0.5) / width, (page.h * 0.5) / height);
  const [w, h] = [Math.round(width * k), Math.round(height * k)];
  const c = vp.toWorld(at);
  const { ids } = vp.apply("Add picture", [
    {
      op: "create",
      id: "tmp_1",
      type: "image",
      parentId: page.id,
      props: {
        name,
        x: Math.round(c.x - w / 2),
        y: Math.round(c.y - h / 2),
        w,
        h,
        asset,
        fit: "fill",
      },
    },
  ]);
  if (ids.tmp_1) s.engine.select([ids.tmp_1]);
}

// pictures laid on the page at a point of the screen, or in its middle
export const addPictures = (s: PdfSession, files: readonly File[], at?: Spot) =>
  s.during("Adding", async () => {
    for (const f of files) await placePicture(s, f, at);
  });
