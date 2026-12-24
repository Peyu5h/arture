"use client";

import { cn } from "@arture/ui";
import { Mascot } from "@arture/ui/agent";
import { CaseSensitive, Image, LayoutTemplate, Shapes, Smile, Sparkle, Upload } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import { agentFocus } from "./ask/focus-store";
import type { Tab } from "./insert/panel";

// what the left side shows: the agent, or a shelf of things to add
export type Panel = "ask" | Tab;

const ITEMS: { id: Tab; label: string; Icon: typeof Shapes }[] = [
  { id: "templates", label: "Design", Icon: LayoutTemplate },
  { id: "elements", label: "Elements", Icon: Shapes },
  { id: "text", label: "Text", Icon: CaseSensitive },
  { id: "uploads", label: "Uploads", Icon: Upload },
  { id: "photos", label: "Photos", Icon: Image },
  { id: "icons", label: "Icons", Icon: Sparkle },
  { id: "stickers", label: "Stickers", Icon: Smile },
];
const mood = () => agentFocus.get().mood;

// labelled panel switcher: a column beside the canvas, a bottom bar on phones
export function Rail({
  panel,
  onPanel,
}: {
  panel: Panel | null;
  onPanel: (t: Panel | null) => void;
}) {
  const feels = useSyncExternalStore(agentFocus.subscribe, mood, () => "idle" as const);
  const item = (id: Panel, label: string, icon: ReactNode, name?: string) => (
    <button
      key={id}
      type="button"
      aria-label={name}
      aria-pressed={panel === id}
      data-anim={id === "text" ? "text-panel" : id}
      onClick={() => onPanel(panel === id ? null : id)}
      className={cn(
        "rail-btn anim flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 md:w-[60px] md:flex-none",
        panel === id &&
          "bg-surface-active text-fg max-md:in-data-[design=made]:bg-transparent max-md:in-data-[design=made]:text-fg-muted",
      )}
    >
      {icon}
      <span className="max-w-full truncate text-[11px] leading-none max-md:text-[10px] max-md:tracking-tight">
        {label}
      </span>
    </button>
  );
  return (
    <nav
      aria-label="Insert"
      className="flex gap-0.5 border-border bg-surface max-md:order-last max-md:justify-around max-md:border-t max-md:px-1 max-md:pb-[env(safe-area-inset-bottom)] md:flex-col md:border-r md:px-1.5 md:py-2"
    >
      {item("ask", "Arture", <Mascot mood={feels} size={24} />, "Ask Arture")}
      <span aria-hidden className="mx-2 my-1 h-px bg-border max-md:hidden" />
      {ITEMS.map(({ id, label, Icon }) =>
        item(
          id,
          label,
          <Icon size={20} strokeWidth={1.25} absoluteStrokeWidth aria-hidden className="text-fg" />,
        ),
      )}
    </nav>
  );
}
