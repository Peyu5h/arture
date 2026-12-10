import { type Engine, renderPage } from "@arture/engine";
import { images } from "@/lib/images";

// renders the page at 2x off screen and downloads it; images already on the canvas are reused
export async function exportPng(engine: Engine, pageId: string, title: string) {
  const page = engine.store.get(pageId);
  if (!page) return { ok: false as const, error: "page missing" };
  const canvas = document.createElement("canvas");
  canvas.width = page.w * 2;
  canvas.height = page.h * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { ok: false as const, error: "canvas unavailable" };
  await document.fonts.ready;
  renderPage(ctx, engine.store, pageId, { x: 0, y: 0, zoom: 2, dpr: 1 }, new Map(), images.get);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (!blob) return { ok: false as const, error: "could not encode png" };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${title.trim() || "design"}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return { ok: true as const };
}
