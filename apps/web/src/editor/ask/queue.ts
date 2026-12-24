import { useEffect, useState } from "react";

export type Queued = { id: string; text: string };
let n = 0;

// requests typed while the agent is busy; the next goes out when the last one is finished.
// stopping the agent, or an error, pauses the rest until the user says go
export function useQueue(
  { idle, failed }: { idle: boolean; failed: boolean },
  send: (text: string) => void,
) {
  const [items, setItems] = useState<Queued[]>([]);
  const [held, setHeld] = useState(false);
  if (held && !items.length) setHeld(false);
  const paused = held || failed;
  const next = () => {
    const [first, ...rest] = items;
    if (!first) return;
    setItems(rest);
    setHeld(false);
    send(first.text);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: next is made anew on every render
  useEffect(() => {
    if (idle && !paused) next();
  }, [idle, paused, items]);
  return {
    items,
    // something typed now has to wait its turn
    lined: items.length > 0 && !paused,
    add: (text: string) => setItems((q) => [...q, { id: `q${++n}`, text }]),
    remove: (id: string) => setItems((q) => q.filter((x) => x.id !== id)),
    hold: () => setHeld(true),
    resume: idle && paused ? next : undefined,
  };
}
