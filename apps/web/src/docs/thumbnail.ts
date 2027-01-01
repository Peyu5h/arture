import type { Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { images } from "@/lib/images";
import { localDocs, UNTITLED_DOC } from "@/lib/local-docs";
import { LOOKS, loadLook } from "./looks";
import { pictureUrl } from "./pictures";
import type { OpenDocument } from "./session";

const W = 248;
const H = 320;
const PAD = 26;
const SIZE: Record<number, number> = { 1: 11, 2: 9, 3: 8 };
const INK = "#1f1d1a";
const SOFT = "#8b867c";

function* pieces(doc: Node): Generator<{ node: Node; mark: string; inset: number }> {
  for (const node of doc.children) {
    if (/List$/.test(node.type.name)) {
      let i = 0;
      for (const item of node.children)
        yield {
          node: item,
          mark:
            node.type.name === "orderedList"
              ? `${++i}.`
              : node.type.name === "taskList"
                ? "▢"
                : "•",
          inset: 9,
        };
    } else yield { node, mark: "", inset: 0 };
  }
}

// a small picture of the first page, with its real words
async function draw(title: string, doc: Node, open: OpenDocument) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  canvas.width = W;
  canvas.height = H;
  const look = open.page.look();
  await loadLook(look);
  const font = (weight: number, size: number) => {
    const own = LOOKS[look][weight > 500 ? "head" : "text"];
    ctx.font = `${weight} ${size}px ${own && `"${own}", `}${getComputedStyle(document.body).fontFamily}`;
  };
  const picture = async (src: string, url?: string | null) => {
    const at = await pictureUrl(src, url);
    return at ? images.load(at) : undefined;
  };
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  let y = 34;
  const cover = open.page.cover();
  const top = cover && ((await picture(cover.src, cover.url)) as HTMLImageElement | undefined);
  if (top && cover) {
    const h = (top.naturalHeight / top.naturalWidth) * W;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, 60);
    ctx.clip();
    ctx.drawImage(top, 0, -(Math.max(0, h - 60) * cover.y), W, Math.max(60, h));
    ctx.restore();
    y = 84;
  }
  const text = (words: string, size: number, x: number, most: number) => {
    const line = size * 1.5;
    let row = "";
    let rows = 0;
    for (const word of words.split(/\s+/)) {
      const next = row ? `${row} ${word}` : word;
      if (ctx.measureText(next).width > W - PAD - x && row) {
        ctx.fillText(row, x, y);
        y += line;
        row = word;
        if (++rows >= most || y > H) return;
      } else row = next;
    }
    ctx.fillText(row, x, y);
    y += line;
  };
  ctx.fillStyle = INK;
  font(600, 15);
  text(title, 15, PAD, 3);
  y += 4;
  for (const { node, mark, inset } of pieces(doc)) {
    if (y > H) break;
    const name = node.type.name;
    if (name === "picture" || name === "design") {
      const { src, url, id, w, h, width } = node.attrs;
      const image = await (name === "design"
        ? images.load(localDocs.thumb(id) ?? "")
        : picture(src, url));
      const across = ((W - PAD * 2) * width) / 100;
      const tall = (across * h) / (w || 1);
      if (image) ctx.drawImage(image, (W - across) / 2, y - 6, across, tall);
      y += tall + 8;
    } else if (name === "table") {
      const rows = Math.min(node.childCount, 8);
      const columns = node.firstChild!.childCount;
      const wide = (W - PAD * 2) / columns;
      ctx.strokeStyle = "#cfcabf";
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; c++) ctx.strokeRect(PAD + c * wide, y - 6 + r * 12, wide, 12);
      y += rows * 12 + 6;
    } else if (name === "horizontalRule") {
      ctx.fillStyle = "#cfcabf";
      ctx.fillRect(PAD, y - 3, W - PAD * 2, 1);
      y += 8;
    } else {
      const level = name === "heading" ? node.attrs.level : 0;
      const size = SIZE[level] ?? 7;
      if (level) y += 5;
      font(level ? 600 : 400, size);
      ctx.fillStyle = level ? INK : "#4a4740";
      if (mark) {
        ctx.fillStyle = SOFT;
        ctx.fillText(mark, PAD, y);
        ctx.fillStyle = "#4a4740";
      }
      text(
        node.attrs.tex ?? node.textBetween(0, node.content.size, " ", " "),
        size,
        PAD + inset,
        5,
      );
      y += level ? 1 : 2;
    }
  }
  return canvas.toDataURL("image/webp", 0.85);
}

// keeps the card on the dashboard in step with the page
export function watchPage(id: string, editor: Editor, open: OpenDocument) {
  let timer = 0;
  let edited = false;
  let title = localDocs.get(id)?.title;
  const run = async () => {
    timer = 0;
    // deleted a moment ago
    if (editor.isDestroyed || !localDocs.get(id)) return;
    const { doc } = editor.state;
    const blank = editor.isEmpty && !open.page.cover();
    const name = localDocs.get(id)?.title ?? UNTITLED_DOC;
    const url = await draw(name, doc, open).catch(() => null);
    if (url) localDocs.setThumb(id, url);
    if (edited) localDocs.update(id, { blank: blank || undefined });
    edited = false;
  };
  const later = () => {
    clearTimeout(timer);
    timer = window.setTimeout(run, 1000);
  };
  const changed = (_: unknown, origin: unknown) => {
    // what came out of storage is not an edit
    if (origin && typeof origin === "object" && "whenSynced" in origin) return;
    edited = true;
    later();
  };
  open.ydoc.on("update", changed);
  const off = localDocs.subscribe(() => {
    const now = localDocs.get(id)?.title;
    if (now !== title) later();
    title = now;
  });
  if (!localDocs.thumb(id)) later();
  const hide = () => document.visibilityState === "hidden" && timer && void run();
  document.addEventListener("visibilitychange", hide);
  return () => {
    open.ydoc.off("update", changed);
    off();
    document.removeEventListener("visibilitychange", hide);
    if (timer) {
      clearTimeout(timer);
      void run();
    }
  };
}
