import type { UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";

// steps back as a document keeps them: a mark is the newest one at some moment
export interface Steps {
  mark: () => unknown;
  canRestore: (mark: unknown) => boolean;
  restore: (mark: unknown) => void;
}

const newest = (messages: readonly UIMessage[]) => messages.findLast((m) => m.role === "user")?.id;

// takes the document back to how it was before a request, whatever happened since
export function useRewind(steps: Steps, messages: readonly UIMessage[]) {
  // the newest step when each request was sent, by the id its message got
  const marks = useRef(new Map<string, unknown>());
  const pending = useRef<{ mark: unknown; after: string | undefined }>(undefined);
  const [undone, setUndone] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    if (!pending.current) return;
    const asked = newest(messages);
    if (!asked || asked === pending.current.after) return;
    marks.current.set(asked, pending.current.mark);
    pending.current = undefined;
  }, [messages]);
  return {
    undone,
    // call before sending a request
    mark() {
      pending.current = { mark: steps.mark(), after: newest(messages) };
    },
    // undefined for one from before a reload, which the steps no longer know
    before: (requestId: string) => marks.current.get(requestId),
    // undefined when there is nothing to go back to; ids are the entries that go with it
    to(mark: unknown, ids: string[]) {
      if (mark === undefined || !steps.canRestore(mark)) return undefined;
      return () => {
        steps.restore(mark);
        setUndone((u) => new Set([...u, ...ids]));
      };
    },
  };
}
