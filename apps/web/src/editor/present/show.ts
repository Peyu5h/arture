import { type Engine, REMOTE } from "@arture/engine";
import { useSyncExternalStore } from "react";
import * as Y from "yjs";
import { z } from "zod";
import { numbered, reset, shown, slidesOf, step, toggled } from "./deck";
import { type Act, actFor } from "./keys";

const State = z.object({
  at: z.string(),
  black: z.boolean(),
  clock: z.object({ spent: z.number(), since: z.number().nullable() }),
});
const Message = z.discriminatedUnion("t", [
  z.object({ t: z.literal("hello") }),
  z.object({ t: z.literal("state"), state: State }),
  z.object({ t: z.literal("doc"), update: z.custom<Uint8Array>((v) => v instanceof Uint8Array) }),
  z.object({ t: z.literal("bye") }),
  z.object({ t: z.literal("end") }),
]);
type State = z.infer<typeof State>;
// typed: the number so far; live: the slides are up in the other window, or in this one
type Seen = State & { typed: string; live: boolean };

// where the talk is; the stage and the presenter window each hold one and keep in step
export class Show {
  private bus: BroadcastChannel;
  private listeners = new Set<() => void>();
  private forget = 0;
  view: Seen;

  constructor(
    readonly engine: Engine,
    docId: string,
    readonly role: "stage" | "presenter",
    at: string,
    private onEnd = () => {},
  ) {
    const stage = role === "stage";
    const clock = { spent: 0, since: stage ? Date.now() : null };
    this.view = { at, black: false, clock, typed: "", live: stage };
    this.bus = new BroadcastChannel(`arture:present:${docId}`);
    this.bus.onmessage = (e) => this.hear(e.data);
    if (stage) {
      this.announce();
      engine.ydoc.on("update", this.sendDoc);
      window.addEventListener("pagehide", this.close);
    } else this.post({ t: "hello" });
  }

  close = () => {
    clearTimeout(this.forget);
    this.engine.ydoc.off("update", this.sendDoc);
    window.removeEventListener("pagehide", this.close);
    if (this.role === "stage") this.post({ t: "bye" });
    this.bus.close();
  };

  private post(m: z.infer<typeof Message>) {
    this.bus.postMessage(m);
  }
  private sendDoc = (update: Uint8Array) => this.post({ t: "doc", update });
  private announce() {
    this.sendDoc(Y.encodeStateAsUpdate(this.engine.ydoc));
    this.sendState();
  }
  private sendState() {
    const { at, black, clock } = this.view;
    this.post({ t: "state", state: { at, black, clock } });
  }

  private hear(data: unknown) {
    const m = Message.safeParse(data).data;
    const stage = this.role === "stage";
    if (m?.t === "state") this.patch({ ...m.state, live: true });
    else if (m?.t === "hello" && stage) this.announce();
    else if (m?.t === "end" && stage) this.onEnd();
    else if (m?.t === "bye" && !stage) this.patch({ live: false });
    else if (m?.t === "doc" && !stage) Y.applyUpdate(this.engine.ydoc, m.update, REMOTE);
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getView = () => this.view;

  private patch(next: Partial<Seen>) {
    this.view = { ...this.view, ...next };
    for (const l of this.listeners) l();
  }
  private set(next: Partial<State>) {
    this.patch(next);
    this.sendState();
  }

  go(at: string | null | undefined) {
    if (at) this.set({ at, black: false });
  }
  pause = () => this.set({ clock: toggled(this.view.clock, Date.now()) });
  restart = () => this.set({ clock: reset(this.view.clock, Date.now()) });
  end = () => this.post({ t: "end" });

  act(a: Act) {
    const { at, black, typed } = this.view;
    const slides = slidesOf(this.engine);
    clearTimeout(this.forget);
    if (typeof a === "object") {
      this.patch({ typed: (typed + a.digit).slice(-3) });
      this.forget = window.setTimeout(() => this.patch({ typed: "" }), 3000);
      return;
    }
    if (typed) this.patch({ typed: "" });
    if (a === "goto") this.go(numbered(slides, typed));
    else if (a === "first") this.go(shown(slides)[0]?.id);
    else if (a === "last") this.go(shown(slides).at(-1)?.id);
    // a black screen comes back to the slide it left
    else if (a === "black" || black) this.set({ black: !black });
    else this.go(step(slides, at, a === "next" ? 1 : -1));
  }
}

export const useShow = (show: Show) =>
  useSyncExternalStore(show.subscribe, show.getView, show.getView);

type Own = "leave" | "full" | "window";
const isOwn = (a: Act): a is Own => a === "leave" || a === "full" || a === "window";

// nothing typed here reaches the editor underneath
export function bindKeys(show: Show, own: (a: Own) => void) {
  const onKey = (e: KeyboardEvent) => {
    e.stopPropagation();
    const { typed } = show.view;
    const press = (e.key === " " || e.key === "Enter") && !typed;
    if (press && (e.target as Element).closest?.("button")) return;
    const a = actFor(e, typed);
    if (!a) return;
    e.preventDefault();
    if (isOwn(a)) own(a);
    else show.act(a);
  };
  const quiet = (e: Event) => e.stopPropagation();
  const others = ["keyup", "copy", "cut", "paste"];
  window.addEventListener("keydown", onKey, true);
  for (const t of others) window.addEventListener(t, quiet, true);
  return () => {
    window.removeEventListener("keydown", onKey, true);
    for (const t of others) window.removeEventListener(t, quiet, true);
  };
}
