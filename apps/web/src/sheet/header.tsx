import { Button, cn, Tooltip } from "@arture/ui";
import { Face } from "@arture/ui/agent";
import { ChevronLeft, Redo2, Undo2 } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useSyncExternalStore } from "react";
import { ModeSwitch } from "@/components/theme-switch";
import { iconBtn } from "@/editor/toolbar";
import { localDocs } from "@/lib/local-docs";
import { icon } from "./bar/icons";
import type { Session } from "./session";
import { ShortcutsButton } from "./shortcuts";
import { useSteps } from "./use-session";

export function Header({
  id,
  session,
  asking,
  onAsk,
  children,
}: {
  id: string;
  session: Session | null;
  asking: boolean;
  onAsk: () => void;
  // what needs an open sheet
  children: ReactNode;
}) {
  const saved = session ? "Saved on this device" : "Opening";
  return (
    <header className="grid h-12 shrink-0 grid-cols-[1fr_auto] items-center gap-2 border-border border-b bg-surface px-2">
      <div className="flex min-w-0 items-center gap-1">
        <Tooltip label="All designs">
          <Button asChild variant="ghost" size="icon" aria-label="All designs">
            <Link href="/app">
              <ChevronLeft {...icon} />
            </Link>
          </Button>
        </Tooltip>
        <Title id={id} />
        <span title={saved} className="flex shrink-0 items-center gap-1.5 text-fg-subtle text-xs">
          <span
            aria-hidden
            className={cn("size-1.5 rounded-full", session ? "bg-success" : "bg-fg-subtle")}
          />
          <span className="max-lg:sr-only">{saved}</span>
        </span>
      </div>
      <div className="flex items-center justify-end gap-1">
        <ShortcutsButton />
        {session && <Steps s={session} />}
        <div className="mx-1 max-md:hidden">
          <ModeSwitch />
        </div>
        {session && (
          <Tooltip label="Ask Arture">
            <button
              type="button"
              aria-label="Ask Arture"
              aria-pressed={asking}
              onClick={onAsk}
              className={cn(iconBtn, asking && "bg-surface-active text-fg")}
            >
              <Face size={20} />
            </button>
          </Tooltip>
        )}
        {children}
      </div>
    </header>
  );
}

function Steps({ s }: { s: Session }) {
  useSteps(s);
  const { history } = s.book;
  return (
    <>
      <Tooltip label="Undo" keys="Mod Z">
        <button
          type="button"
          aria-label="Undo"
          data-anim="undo"
          disabled={!history.canUndo()}
          onClick={() => s.undo()}
          className={cn(iconBtn, "anim")}
        >
          <Undo2 {...icon} />
        </button>
      </Tooltip>
      <Tooltip label="Redo" keys="Mod Shift Z">
        <button
          type="button"
          aria-label="Redo"
          data-anim="redo"
          disabled={!history.canRedo()}
          onClick={() => s.redo()}
          className={cn(iconBtn, "anim")}
        >
          <Redo2 {...icon} />
        </button>
      </Tooltip>
    </>
  );
}

function Title({ id }: { id: string }) {
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const title = docs.find((d) => d.id === id)?.title ?? "Untitled sheet";
  return (
    <>
      <h1 className="sr-only">{title}</h1>
      <input
        aria-label="Sheet title"
        defaultValue={title}
        key={title}
        onBlur={(e) => {
          const next = e.target.value.trim();
          if (next && next !== title) localDocs.update(id, { title: next });
          else e.target.value = title;
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.value = title;
          if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
        }}
        className="h-7 w-48 min-w-0 shrink truncate rounded-sm bg-transparent px-1.5 font-medium text-sm outline-none hover:bg-surface-hover focus:bg-surface focus:ring-1 focus:ring-ring"
      />
    </>
  );
}
