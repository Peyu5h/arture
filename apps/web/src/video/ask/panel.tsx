"use client";

import type { ComponentProps } from "react";
import { Chat } from "./chat";

export function AskPanel(props: ComponentProps<typeof Chat>) {
  return (
    <section
      aria-label="Ask Arture"
      className="flex h-full min-h-0 flex-col"
      onKeyDown={(e) => {
        // back to the timeline and its shortcuts
        if (e.key === "Escape") (e.target as HTMLElement).blur();
      }}
    >
      <Chat {...props} />
    </section>
  );
}
