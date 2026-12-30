import type { FromWorker, TaskName, Tasks } from "./protocol";

type Waiting = { resolve: (v: never) => void; reject: (e: Error) => void };

// files are read and written beside the page, which stays usable meanwhile
export class Work {
  private worker: Worker | null = null;
  private waiting = new Map<number, Waiting>();
  private count = 0;

  private start() {
    const worker = new Worker(new URL("./pdf.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
      const wait = this.waiting.get(data.id);
      this.waiting.delete(data.id);
      if ("error" in data) wait?.reject(new Error(data.error));
      else wait?.resolve(data.value as never);
    };
    worker.onerror = () => this.stop("It stopped early. The file may be too large.");
    return worker;
  }

  run<K extends TaskName>(name: K, give: Tasks[K]["give"]): Promise<Tasks[K]["get"]> {
    this.worker ??= this.start();
    const id = ++this.count;
    this.worker.postMessage({ id, name, give });
    return new Promise((resolve, reject) => this.waiting.set(id, { resolve, reject }));
  }

  stop(why = "Closed") {
    this.worker?.terminate();
    this.worker = null;
    for (const { reject } of this.waiting.values()) reject(new Error(why));
    this.waiting.clear();
  }
}
