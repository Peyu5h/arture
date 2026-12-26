import { useEffect, useLayoutEffect } from "react";
import type { LineProps } from "./link";
import type { Session } from "./session";

// a line to the agent draws nothing itself: its state goes up to the panel around it
export function useHandUp(s: Session, { take, onChange }: LineProps) {
  useLayoutEffect(() => onChange(s));
  // what was typed before the line was up goes out as soon as it is
  // biome-ignore lint/correctness/useExhaustiveDependencies: send is made anew on every render
  useEffect(() => {
    const asked = s.up && take();
    if (asked) s.send(asked.text, asked.piece, asked.start);
  }, [s.up, take]);
}
