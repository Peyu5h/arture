import type { NodeOf } from "@arture/schema";
import { AnnotationMode, type PDFPageProxy, type RenderTask } from "pdfjs-dist";
import type { Reader } from "./reader";
import type { Work } from "./work/work";

export type Source = NonNullable<NodeOf<"page">["source"]>;
type Drawn = { canvas: HTMLCanvasElement; scale: number };
type Wish = { source: Source; scale: number; key: string };

// px that drawn pages may take together, and one page alone
const KEPT = 60e6;
const LARGEST = 16e6;
// a page drawn this much too small still looks right
const ENOUGH = 0.8;
// pages scrolled past quickly are not worth drawing any more
const WAITING = 24;

// the page as it is written, whichever way it is turned
const nameOf = ({ file, page, gone }: Source) =>
  gone.length ? `${file}/${page}/${gone.map(([n]) => n).join(".")}` : file;
// the part of a page that is seen, as a name
export const placeOf = ({ file, page, turn, off }: Source) =>
  `${file}/${page}/${turn}/${off?.join() ?? ""}`;
const keyOf = (s: Source) => `${nameOf(s)}/${placeOf(s)}`;

// from a page as it is written to what is seen of it, and how large that is
export function viewOf(page: PDFPageProxy, { turn, off }: Pick<Source, "turn" | "off">, scale = 1) {
  const [top, right, bottom, left] = off ?? [0, 0, 0, 0];
  const view = page.getViewport({
    scale,
    rotation: (page.rotate + turn) % 360,
    offsetX: -left * scale,
    offsetY: -top * scale,
  });
  const [w, h] = [view.width - (left + right) * scale, view.height - (top + bottom) * scale];
  return { view, w, h };
}

// pages drawn from their files, sharp enough for how they are looked at. the last one drawn is
// shown until a better one is ready
export class Sheets {
  private drawn = new Map<string, Drawn>();
  private wishes = new Map<string, Wish>();
  private running: { key: string; task?: RenderTask } | null = null;
  private broken = new Set<string>();
  // the newest picture of a page, whatever was taken out of it
  private last = new Map<string, string>();
  // the cut version of a page that is open now, by the page it stands for
  private cut = new Map<string, string>();

  constructor(
    private reader: Reader,
    private work: Work,
    private bytes: (file: string) => Promise<Uint8Array>,
    private arrived: () => void,
  ) {}

  // the page of a file as the document has it now
  async page(source: Source): Promise<PDFPageProxy> {
    const { file, page, gone, strings } = source;
    if (!gone.length) return this.reader.page(file, page);
    const name = nameOf(source);
    const place = `${file}/${page}`;
    const before = this.cut.get(place);
    if (before && before !== name) this.reader.drop(before);
    this.cut.set(place, name);
    return this.reader.page(name, 0, async () => {
      const cut = { file, page, gone, strings };
      const out = await this.work.run("cut", cut);
      if (out !== "bytes") return out;
      const made = await this.work.run("cut", { ...cut, bytes: await this.bytes(file) });
      if (made === "bytes") throw new Error("The file could not be read");
      return made;
    });
  }

  // null while nothing is there to show
  get(source: Source, scale: number): Drawn | null {
    const key = keyOf(source);
    const hit = this.drawn.get(key);
    if (hit) {
      this.drawn.delete(key);
      this.drawn.set(key, hit);
    }
    const good = hit && hit.scale >= Math.min(scale, this.sharpest(hit)) * ENOUGH;
    if (!good && !this.broken.has(key)) {
      const most = Math.max(scale, this.wishes.get(key)?.scale ?? 0);
      this.wishes.delete(key);
      this.wishes.set(key, { source, scale: most, key });
      const [oldest] = this.wishes.keys();
      if (this.wishes.size > WAITING && oldest) this.wishes.delete(oldest);
      this.next();
    }
    return hit ?? this.drawn.get(this.last.get(placeOf(source)) ?? "") ?? null;
  }
  // draws a page before it is needed; throws when it cannot be drawn
  async ready(source: Source, scale: number) {
    const key = keyOf(source);
    this.drawn.set(key, await this.paint(await this.page(source), source, scale));
    this.last.set(placeOf(source), key);
    this.tidy();
  }
  failed = (source: Source) => this.broken.has(keyOf(source));

  // the best a page of this size can be drawn
  private sharpest({ canvas, scale }: Drawn) {
    return scale * Math.sqrt(LARGEST / (canvas.width * canvas.height));
  }

  private next() {
    if (this.running) return;
    const wish = [...this.wishes.values()].at(-1);
    if (!wish) return;
    this.wishes.delete(wish.key);
    this.running = { key: wish.key };
    void this.ready(wish.source, wish.scale)
      .catch(() => this.broken.add(wish.key))
      .finally(() => {
        this.running = null;
        this.arrived();
        this.next();
      });
  }

  // a page on a canvas of its own, no larger than a browser can hold
  async paint(page: PDFPageProxy, as: Pick<Source, "turn" | "off">, wanted: number) {
    const whole = viewOf(page, as);
    const scale = Math.min(wanted, Math.sqrt(LARGEST / (whole.w * whole.h)));
    const { view: viewport, w, h } = viewOf(page, as, scale);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w));
    canvas.height = Math.max(1, Math.round(h));
    const task = page.render({ canvas, viewport, annotationMode: AnnotationMode.ENABLE_FORMS });
    if (this.running) this.running.task = task;
    await task.promise;
    page.cleanup();
    return { canvas, scale };
  }

  private tidy() {
    const px = ({ canvas }: Drawn) => canvas.width * canvas.height;
    let held = [...this.drawn.values()].reduce((n, d) => n + px(d), 0);
    for (const [key, d] of this.drawn) {
      if (held <= KEPT || this.drawn.size < 2) break;
      this.drawn.delete(key);
      held -= px(d);
      d.canvas.width = 0;
    }
  }

  close() {
    this.wishes.clear();
    this.running?.task?.cancel();
    for (const { canvas } of this.drawn.values()) canvas.width = 0;
    this.drawn.clear();
  }
}
