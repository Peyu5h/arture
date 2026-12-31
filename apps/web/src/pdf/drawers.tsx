import { cn } from "@arture/ui";
import { Files, SlidersHorizontal } from "lucide-react";

const DRAWERS = [
  ["Pages", Files],
  ["Settings", SlidersHorizontal],
] as const;
export type Drawer = (typeof DRAWERS)[number][0];

export const Drawers = (p: { open: Drawer | null; onOpen: (d: Drawer | null) => void }) => (
  <nav
    aria-label="Panels"
    className="grid shrink-0 grid-cols-2 border-border border-t bg-surface md:hidden"
  >
    {DRAWERS.map(([name, Icon]) => (
      <button
        key={name}
        type="button"
        aria-expanded={p.open === name}
        onClick={() => p.onOpen(p.open === name ? null : name)}
        className={cn(
          "flex h-11 items-center justify-center gap-2 text-fg-muted text-xs focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active",
          p.open === name && "text-fg",
        )}
      >
        <Icon size={16} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
        {name}
      </button>
    ))}
  </nav>
);
// how a panel lies over the pages on a phone
export const drawerClass = (open: boolean) =>
  cn(
    "max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:h-1/2 max-md:w-full max-md:border-x-0 max-md:border-t",
    !open && "max-md:hidden",
  );
