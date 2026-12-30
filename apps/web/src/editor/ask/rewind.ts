import type { Engine, Journal } from "@arture/engine";
import type { UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";

// a request from before a reload, which the undo stack no longer knows
class Kept {
  constructor(readonly id: string) {}
}

const newest = (messages: readonly UIMessage[]) => messages.findLast((m) => m.role === "user")?.id;

// takes the design back to how it was before a request, whatever happened since
export function useRewind(
  { history }: Pick<Engine, "history">,
  messages: readonly UIMessage[],
  kept?: { journal: Journal; ready: Promise<void> },
) {
  // the newest undo step when each request was sent, by the id its message got
  const marks = useRef(new Map<string, unknown>());
  const pending = useRef<{ mark: unknown; after: string | undefined }>(undefined);
  const [undone, setUndone] = useState<ReadonlySet<string>>(new Set());
  const [, setReady] = useState(false);
  const journal = kept?.journal;
  useEffect(() => {
    void kept?.ready.then(() => setReady(true));
  }, [kept]);
  useEffect(() => {
    if (!pending.current) return;
    const asked = newest(messages);
    if (!asked || asked === pending.current.after) return;
    marks.current.set(asked, pending.current.mark);
    journal?.name(asked);
    pending.current = undefined;
  }, [messages, journal]);
  return {
    undone,
    // call before sending a request
    mark() {
      pending.current = { mark: history.mark(), after: newest(messages) };
      journal?.begin();
    },
    before: (requestId: string) =>
      marks.current.has(requestId) ? marks.current.get(requestId) : new Kept(requestId),
    // undefined when there is nothing to go back to; ids are the entries that go with it
    to(mark: unknown, ids: string[]) {
      const old = mark instanceof Kept;
      if (mark === undefined || !(old ? journal?.canRestore(mark.id) : history.canRestore(mark)))
        return undefined;
      return () => {
        if (old) journal?.restore(mark.id);
        else {
          history.restore(mark);
          journal?.settle();
        }
        setUndone((u) => new Set([...u, ...ids]));
      };
    },
  };
}
