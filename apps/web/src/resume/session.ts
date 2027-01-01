import { type Check, Cv, checks, type Laid, type Ref } from "@arture/resume";
import type * as Y from "yjs";
import type { Steps } from "@/components/editor-header";

// a place in the form: in the head of the page, or in a part
export type Spot = Ref & { field?: string; point?: number };

type Open = {
  // what is unfolded in the form
  spot: Spot | null;
  // goes up when somebody asked to be taken there
  jumps: number;
  searching: boolean;
  library: boolean;
  importing: boolean;
  // a file window is asked for
  picking: boolean;
  zoom: number;
};

// an open resume, and what is shown around it
export class ResumeSession implements Steps {
  readonly cv: Cv;
  laid: Laid | null = null;
  spot: Open["spot"] = null;
  jumps = 0;
  searching = false;
  library = false;
  importing = false;
  picking = false;
  zoom = 1;
  private version = 0;
  private listeners = new Set<() => void>();
  private off: () => void;

  constructor(
    readonly id: string,
    readonly ydoc: Y.Doc,
  ) {
    this.cv = new Cv(ydoc);
    this.off = this.cv.onChange(this.tell);
    this.cv.history.on("stack-item-added", this.tell);
  }
  close() {
    this.off();
    this.cv.history.destroy();
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  };
  getVersion = () => this.version;
  private tell = () => {
    this.version++;
    for (const l of this.listeners) l();
  };
  set<K extends keyof Open>(key: K, value: Open[K]) {
    if (Object.is(this[key], value)) return;
    Object.assign(this, { [key]: value });
    this.tell();
  }
  setLaid(laid: Laid) {
    this.laid = laid;
    this.tell();
  }
  // unfolds it in the form and puts the cursor there
  go(spot: Spot) {
    this.spot = spot;
    this.jumps++;
    this.tell();
  }

  canUndo = () => this.cv.history.canUndo();
  canRedo = () => this.cv.history.canRedo();
  undo = () => void this.cv.history.undo();
  redo = () => void this.cv.history.redo();

  get checks(): Check[] {
    return checks(this.cv.value, this.laid?.pages.length);
  }
}
