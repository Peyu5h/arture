import { cn } from "@arture/ui";
import { Face } from "@arture/ui/agent";
import type { LucideIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { type ReactNode, useSyncExternalStore } from "react";
import { agentFocus } from "@/editor/ask/focus-store";

export type RailItem<P extends string> = {
  id: P;
  label: string;
  Icon: LucideIcon;
  // how many wait in it
  count?: number;
  className?: string;
};

const mood = () => agentFocus.get().mood;
// it only moves once somebody has met it, so looking at a file costs no animation code
const Mascot = dynamic(() => import("@arture/ui/agent").then((m) => m.Mascot), {
  ssr: false,
  loading: () => <Face />,
});

// the panels of the left side by name, the agent first: a column on a desk, a bar on a phone
export function EditorRail<P extends string>({
  items,
  panel,
  met,
  onPanel,
}: {
  items: readonly RailItem<P>[];
  panel: P | "ask" | null;
  // the agent has been opened
  met: boolean;
  onPanel: (p: P | "ask" | null) => void;
}) {
  const feels = useSyncExternalStore(agentFocus.subscribe, mood, () => "idle" as const);
  const item = (id: P | "ask", label: string, icon: ReactNode, name?: string, extra?: string) => (
    <button
      key={id}
      type="button"
      aria-label={name}
      aria-pressed={panel === id}
      data-anim={id === "text" ? "text-panel" : id}
      onClick={() => onPanel(panel === id ? null : id)}
      className={cn(
        "rail-btn anim relative flex h-14 min-w-[60px] shrink-0 flex-col items-center justify-center gap-1 rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 max-md:flex-1 md:w-[60px]",
        panel === id && "bg-surface-active text-fg",
        extra,
      )}
    >
      {icon}
      <span className="text-[11px] leading-none">{label}</span>
    </button>
  );
  return (
    <nav
      aria-label="Panels"
      data-chrome
      className="flex shrink-0 gap-0.5 overflow-auto border-border bg-surface [scrollbar-width:none] max-md:order-last max-md:border-t max-md:px-1 max-md:pb-[env(safe-area-inset-bottom)] md:flex-col md:border-r md:px-1.5 md:py-2"
    >
      {item("ask", "Arture", met ? <Mascot mood={feels} size={24} /> : <Face />, "Ask Arture")}
      <span aria-hidden className="mx-2 my-1 h-px shrink-0 bg-border max-md:hidden" />
      {items.map(({ id, label, Icon, count, className }) =>
        item(
          id,
          label,
          <>
            <Icon
              size={20}
              strokeWidth={1.25}
              absoluteStrokeWidth
              aria-hidden
              className="text-fg"
            />
            {!!count && (
              <span className="absolute top-1.5 right-3 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-fg px-1 text-[9px] text-bg tabular-nums">
                {count}
              </span>
            )}
          </>,
          count ? `${label}, ${count}` : undefined,
          className,
        ),
      )}
    </nav>
  );
}
