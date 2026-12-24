"use client";

import { PresenceContext } from "motion/react";
import {
  type ComponentProps,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AskPanel } from "./ask/ask-panel";
import type { Early } from "./ask-shell";

const PRESENT = { id: "ask", isPresent: true, register: () => () => {} };
const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;

// the agent's panel in the place of its shell: nothing that was on screen fades in again, and
// what was tapped or typed meanwhile happens here
export function AskLive({
  early,
  ...props
}: ComponentProps<typeof AskPanel> & { early: RefObject<Early> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState(true);
  const presence = useMemo(
    () => ({ ...PRESENT, ...(still && { initial: false as const }) }),
    [still],
  );
  useEffect(() => setStill(false), []);

  useLayoutEffect(() => {
    const { tap, text, send, caret } = early.current;
    early.current = {};
    const box = ref.current?.querySelector("textarea");
    if (box && text) {
      setValue.call(box, text);
      box.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (caret) box?.focus({ preventScroll: true });
    if (!tap && !send) return;
    // once the panel is connected to the design
    setTimeout(() => {
      if (send) return box?.form?.requestSubmit();
      const buttons = ref.current?.querySelectorAll("button") ?? [];
      [...buttons].find((b) => [b.textContent, b.ariaLabel].includes(tap ?? ""))?.click();
    });
  }, [early]);

  return (
    <div ref={ref} className="h-full">
      <PresenceContext value={presence}>
        <AskPanel {...props} />
      </PresenceContext>
    </div>
  );
}
