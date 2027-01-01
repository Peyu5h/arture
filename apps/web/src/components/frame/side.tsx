"use client";

import { cn } from "@arture/ui";
import { X } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { asked } from "@/lib/first-ask";
import { localDocs } from "@/lib/local-docs";
import { Pull } from "./pull";
import { EditorRail, type RailItem } from "./rail";

const SIDE =
  "z-20 flex min-h-0 shrink-0 flex-col border-border bg-surface max-md:order-1 max-md:h-(--panel,50%) max-md:border-t md:w-[340px] md:border-r [&[hidden]]:hidden";

export type SideState<P extends string> = {
  panel: P | "ask" | null;
  // goes up each time the message box is asked for; 0 until somebody met the agent
  asks: number;
  show: (p: P | "ask" | null) => void;
};

// which panel of the left side is open. a file with a conversation opens on it
export function useSide<P extends string>(id: string, first: P | "ask" | null = null) {
  const [{ panel, asks }, set] = useState<Omit<SideState<P>, "show">>({ panel: null, asks: 0 });
  const show = useCallback(
    (panel: P | "ask" | null) =>
      set((was) => ({ panel, asks: panel === "ask" ? was.asks + 1 : was.asks })),
    [],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: once for each file
  useEffect(() => {
    const roomy = matchMedia("(min-width: 1024px)").matches;
    if (asked(id) || (roomy && localDocs.get(id)?.chat)) show("ask");
    else if (roomy && first) show(first);
  }, [id]);
  return { panel, asks, show };
}

// the left side of every editor: names of the panels, and the open one beside them
export function Side<P extends string>({
  side: { panel, asks, show },
  items,
  ask,
  children,
}: {
  side: SideState<P>;
  items: readonly RailItem<P>[];
  // the conversation. it stays behind the other panels, so its work goes on
  ask: ReactNode;
  children: (panel: P) => ReactNode;
}) {
  const talk = useRef<HTMLDivElement>(null);
  const beside = useRef<HTMLElement>(null);
  const close = () => show(null);
  const open = panel === "ask" ? undefined : items.find((i) => i.id === panel);
  return (
    <>
      <EditorRail items={items} panel={panel} met={asks > 0} onPanel={show} />
      {asks > 0 && (
        <div ref={talk} data-chrome className={SIDE} hidden={panel !== "ask"}>
          <Pull panel={talk} onClose={close} />
          {ask}
        </div>
      )}
      {open && (
        <aside
          ref={beside}
          aria-label={open.label}
          data-chrome
          className={cn(SIDE, open.className)}
        >
          <Pull panel={beside} onClose={close} />
          <PanelHead title={open.label} onClose={close} />
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children(open.id)}</div>
        </aside>
      )}
    </>
  );
}

export function PanelHead({ title, onClose }: { title: string; onClose?: () => void }) {
  return (
    <header className="flex h-10 shrink-0 items-center justify-between border-border border-b pr-1.5 pl-3">
      <h2 className="font-medium text-sm">{title}</h2>
      {onClose && (
        <button
          type="button"
          aria-label="Close panel"
          onClick={onClose}
          className="grid size-7 place-items-center rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X size={15} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
        </button>
      )}
    </header>
  );
}
