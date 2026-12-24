import { useEffect, useState } from "react";
import { type Clock, clockText, elapsed } from "./deck";

// now, a few times a second
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function Elapsed({ clock, className }: { clock: Clock; className?: string }) {
  const now = useNow();
  return (
    <span role="timer" aria-label="Time so far" className={className}>
      {clockText(elapsed(clock, Math.max(now, clock.since ?? 0)))}
    </span>
  );
}
