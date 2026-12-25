import type { Engine } from "@arture/engine";
import type { UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";

// takes the design back to how it was before a request, whatever happened since
export function useRewind({ history }: Pick<Engine, "history">, messages: readonly UIMessage[]) {
  // the newest undo step when each request was sent, by the id its message got
  const marks = useRef(new Map<string, unknown>());
  const pending = useRef<unknown>(undefined);
  const [undone, setUndone] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    if (pending.current === undefined) return;
    const asked = messages.findLast((m) => m.role === "user");
    if (!asked || marks.current.has(asked.id)) return;
    marks.current.set(asked.id, pending.current);
    pending.current = undefined;
  }, [messages]);
  return {
    undone,
    // call before sending a request
    mark() {
      pending.current = history.mark();
    },
    before: (requestId: string) => marks.current.get(requestId),
    // undefined when there is nothing to go back to; ids are the entries that go with it
    to(mark: unknown, ids: string[]) {
      if (mark === undefined || !history.canRestore(mark)) return undefined;
      return () => {
        history.restore(mark);
        setUndone((u) => new Set([...u, ...ids]));
      };
    },
  };
}
