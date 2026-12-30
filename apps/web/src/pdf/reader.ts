import { getDocument, type PDFDocumentLoadingTask, type PDFPageProxy, PDFWorker } from "pdfjs-dist";

const HOME = process.env.PDFJS!;

// opened files by name; everything they fetch comes from this site
export class Reader {
  private thread = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), {
    type: "module",
  });
  private worker = new PDFWorker({ port: this.thread as never });
  private open = new Map<string, PDFDocumentLoadingTask>();
  private tasks = new Map<string, Promise<PDFDocumentLoadingTask>>();

  constructor(private get: (file: string) => Promise<Uint8Array>) {}

  private load(data: Uint8Array) {
    return getDocument({
      data,
      worker: this.worker,
      verbosity: 0,
      // fonts are kept after they are drawn, since a changed line is written in them
      fontExtraProperties: true,
      cMapUrl: `${HOME}cmaps/`,
      standardFontDataUrl: `${HOME}standard_fonts/`,
      iccUrl: `${HOME}iccs/`,
      wasmUrl: `${HOME}wasm/`,
    });
  }

  private task(name: string, bytes: () => Promise<Uint8Array>) {
    let task = this.tasks.get(name);
    if (!task) {
      task = bytes().then((b) => {
        const made = this.load(b);
        this.open.set(name, made);
        return made;
      });
      task.catch(() => this.tasks.delete(name));
      this.tasks.set(name, task);
    }
    return task;
  }

  // under another name when the bytes are not the file's own
  async file(name: string, bytes = () => this.get(name)) {
    return (await this.task(name, bytes)).promise;
  }
  async page(name: string, page: number, bytes?: () => Promise<Uint8Array>): Promise<PDFPageProxy> {
    return (await this.file(name, bytes)).getPage(page + 1);
  }
  drop(name: string) {
    void this.open.get(name)?.destroy();
    this.open.delete(name);
    this.tasks.delete(name);
  }

  close() {
    for (const task of this.open.values()) void task.destroy();
    this.worker.destroy();
    this.thread.terminate();
  }
}
