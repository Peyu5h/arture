"use client";

import { cn } from "@arture/ui";
import { CaseSensitive, Image, LayoutTemplate, Shapes, Smile, Sparkle, Upload } from "lucide-react";
import type { Tab } from "./insert/panel";

const ITEMS: { id: Tab; label: string; Icon: typeof Shapes }[] = [
  { id: "templates", label: "Design", Icon: LayoutTemplate },
  { id: "elements", label: "Elements", Icon: Shapes },
  { id: "text", label: "Text", Icon: CaseSensitive },
  { id: "uploads", label: "Uploads", Icon: Upload },
  { id: "photos", label: "Photos", Icon: Image },
  { id: "icons", label: "Icons", Icon: Sparkle },
  { id: "stickers", label: "Stickers", Icon: Smile },
];

// labelled panel switcher: a column beside the canvas, a bottom bar on phones
export function Rail({ panel, onPanel }: { panel: Tab | null; onPanel: (t: Tab | null) => void }) {
  return (
    <nav
      aria-label="Insert"
      className="flex gap-0.5 border-border bg-surface max-md:order-last max-md:justify-around max-md:border-t max-md:px-1 max-md:pb-[env(safe-area-inset-bottom)] md:flex-col md:border-r md:px-1.5 md:py-2"
    >
      {ITEMS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={panel === id}
          data-anim={id === "text" ? "text-panel" : id}
          onClick={() => onPanel(panel === id ? null : id)}
          className={cn(
            "rail-btn anim flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 md:w-[60px] md:flex-none",
            panel === id && "bg-surface-active text-fg",
          )}
        >
          <Icon size={20} strokeWidth={1.25} absoluteStrokeWidth aria-hidden className="text-fg" />
          <span className="text-[11px] leading-none">{label}</span>
        </button>
      ))}
    </nav>
  );
}
