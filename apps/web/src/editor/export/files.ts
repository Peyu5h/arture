import { strToU8, zipSync } from "fflate";

export type Out = { name: string; blob: Blob };

export const safeName = (s: string) => s.trim().replace(/[\\/:*?"<>|]+/g, "-") || "design";

// one file downloads as is; several pages go into one zip so the browser does not block them
export async function download(files: Out[], zipName: string) {
  let out = files[0]!;
  if (files.length > 1) {
    const entries: Record<string, Uint8Array> = {};
    for (const f of files) entries[f.name] = new Uint8Array(await f.blob.arrayBuffer());
    out = {
      name: `${zipName}.zip`,
      blob: new Blob([zipSync(entries, { level: 0 })], { type: "application/zip" }),
    };
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(out.blob);
  a.download = out.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return out;
}

export const text = (s: string) => strToU8(s);

const probe = () => document.createElement("canvas").getContext("2d")!;
let ctx: CanvasRenderingContext2D | undefined;

// any css colour to rgb 0..1 and alpha, using the browser's own parser
export function rgba(css: string) {
  ctx ??= probe();
  ctx.fillStyle = "#000";
  ctx.fillStyle = css;
  const v = String(ctx.fillStyle);
  if (v.startsWith("#"))
    return {
      r: parseInt(v.slice(1, 3), 16) / 255,
      g: parseInt(v.slice(3, 5), 16) / 255,
      b: parseInt(v.slice(5, 7), 16) / 255,
      a: 1,
    };
  const [r = 0, g = 0, b = 0, a = 1] = (v.match(/[\d.]+/g) ?? []).map(Number);
  return { r: r / 255, g: g / 255, b: b / 255, a };
}

export async function dataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
