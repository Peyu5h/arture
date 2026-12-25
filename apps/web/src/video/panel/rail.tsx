import { cn } from "@arture/ui";
import { Captions, CaseSensitive, Clapperboard, SlidersHorizontal } from "lucide-react";

export type Panel = "media" | "text" | "captions" | "adjust";
const ITEMS: { id: Panel; label: string; Icon: typeof Clapperboard }[] = [
  { id: "media", label: "Media", Icon: Clapperboard },
  { id: "text", label: "Text", Icon: CaseSensitive },
  { id: "captions", label: "Captions", Icon: Captions },
  // the inspector has its own column on wide screens
  { id: "adjust", label: "Adjust", Icon: SlidersHorizontal },
];

export function Rail({
  panel,
  onPanel,
}: {
  panel: Panel | null;
  onPanel: (p: Panel | null) => void;
}) {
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
            id === "adjust" && "lg:hidden",
          )}
        >
          <Icon size={20} strokeWidth={1.25} absoluteStrokeWidth aria-hidden className="text-fg" />
          <span className="text-[11px] leading-none">{label}</span>
        </button>
      ))}
    </nav>
  );
}
