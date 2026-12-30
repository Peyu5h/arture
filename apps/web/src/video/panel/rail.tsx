import { cn } from "@arture/ui";
import { Face } from "@arture/ui/agent";
import {
  AudioLines,
  Blend,
  Captions,
  CaseSensitive,
  Clapperboard,
  LayoutTemplate,
  Orbit,
  Shapes,
  SlidersHorizontal,
  Sparkle,
} from "lucide-react";
import dynamic from "next/dynamic";
import { type ReactNode, useSyncExternalStore } from "react";
import { agentFocus } from "@/editor/ask/focus-store";

// what the left side shows: the agent, or a shelf of things to add
export type Shelf =
  | "media"
  | "text"
  | "stickers"
  | "transitions"
  | "effects"
  | "animations"
  | "sounds"
  | "captions"
  | "templates"
  | "adjust";
export type Panel = "ask" | Shelf;
const ITEMS: { id: Shelf; label: string; Icon: typeof Clapperboard }[] = [
  { id: "media", label: "Media", Icon: Clapperboard },
  { id: "templates", label: "Templates", Icon: LayoutTemplate },
  { id: "text", label: "Text", Icon: CaseSensitive },
  { id: "stickers", label: "Stickers", Icon: Shapes },
  { id: "transitions", label: "Transitions", Icon: Blend },
  { id: "effects", label: "Effects", Icon: Sparkle },
  { id: "animations", label: "Animate", Icon: Orbit },
  { id: "sounds", label: "Sounds", Icon: AudioLines },
  { id: "captions", label: "Captions", Icon: Captions },
  // the inspector has its own column on wide screens
  { id: "adjust", label: "Adjust", Icon: SlidersHorizontal },
];

const mood = () => agentFocus.get().mood;
// it only moves once somebody has met it, so looking at a video costs no animation code
const Mascot = dynamic(() => import("@arture/ui/agent").then((m) => m.Mascot), {
  ssr: false,
  loading: () => <Face />,
});

export function Rail({
  panel,
  met,
  onPanel,
}: {
  panel: Panel | null;
  // the agent has been opened
  met: boolean;
  onPanel: (p: Panel | null) => void;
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
        "rail-btn anim flex h-14 shrink-0 flex-col items-center justify-center gap-1 rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 min-w-[60px] md:h-[52px] md:w-[60px]",
        panel === id && "bg-surface-active text-fg",
        id === "adjust" && "lg:hidden",
      )}
    >
      {icon}
      <span className="text-[11px] leading-none">{label}</span>
    </button>
  );
  return (
    <nav
      aria-label="Insert"
      className="flex gap-0.5 overflow-auto border-border bg-surface [scrollbar-width:none] max-md:order-last max-md:border-t max-md:px-1 max-md:pb-[env(safe-area-inset-bottom)] md:flex-col md:border-r md:px-1.5 md:py-2"
    >
      {item("ask", "Arture", met ? <Mascot mood={feels} size={24} /> : <Face />, "Ask Arture")}
      <span aria-hidden className="mx-2 my-1 h-px shrink-0 bg-border max-md:hidden" />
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
