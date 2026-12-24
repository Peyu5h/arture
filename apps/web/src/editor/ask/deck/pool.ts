export type Work = {
  state: "waiting" | "drawing" | "done" | "failed";
  // while it is drawn
  doing?: string | undefined;
  error?: { message?: string } | undefined;
};
export type Draw<T> = (job: T, signal: AbortSignal, say: (doing: string) => void) => Promise<void>;

// works through jobs in their order, a few at a time. one that fails holds up nobody, and a stop
// reaches those at work and those still waiting
export function pool<T>(draw: Draw<T>, limit = 3) {
  let all: ReadonlyMap<string, Work> = new Map();
  const line: { id: string; job: T }[] = [];
  const listeners = new Set<() => void>();
  let stop = new AbortController();
  let at = 0;
  let idle = () => {};
  const set = (id: string, work?: Work) => {
    const next = new Map(all);
    if (work) next.set(id, work);
    else next.delete(id);
    all = next;
    for (const l of listeners) l();
  };
  const go = async (id: string, job: T) => {
    const { signal } = stop;
    at++;
    set(id, { state: "drawing" });
    try {
      await draw(job, signal, (doing) => {
        if (!signal.aborted && all.get(id)?.doing !== doing) set(id, { state: "drawing", doing });
      });
      set(id, signal.aborted ? undefined : { state: "done" });
    } catch (e) {
      set(id, signal.aborted ? undefined : { state: "failed", error: e as Error });
    }
    at--;
    fill();
    if (!at) idle();
  };
  const fill = () => {
    while (at < limit && line.length) {
      const { id, job } = line.shift()!;
      void go(id, job);
    }
  };
  return {
    get: () => all,
    busy: () => [...all.values()].some((w) => w.state === "waiting" || w.state === "drawing"),
    add(id: string, job: T) {
      const { state } = all.get(id) ?? {};
      if (state === "waiting" || state === "drawing") return;
      line.push({ id, job });
      set(id, { state: "waiting" });
      fill();
    },
    // resolves when the last of them has put its pen down
    async stop() {
      for (const { id } of line.splice(0)) set(id);
      const quiet = new Promise<void>((r) => {
        idle = r;
      });
      stop.abort();
      stop = new AbortController();
      if (at) await quiet;
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}
export type Pool<T> = ReturnType<typeof pool<T>>;
