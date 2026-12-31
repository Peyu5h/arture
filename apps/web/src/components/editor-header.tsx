import { Button, cn, Tooltip } from "@arture/ui";
import { ChevronLeft, Command, Redo2, Undo2 } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useSyncExternalStore } from "react";
import { ModeSwitch } from "@/components/theme-switch";
import { iconBtn } from "@/editor/toolbar";
import { localDocs } from "@/lib/local-docs";

const icon = { size: 16, strokeWidth: 1.25, absoluteStrokeWidth: true, "aria-hidden": true };

// the steps of an open file, for the two arrows
export type Steps = {
  subscribe: (l: () => void) => () => void;
  getVersion: () => number;
  canUndo: () => boolean;
  canRedo: () => boolean;
  undo: () => void;
  redo: () => void;
};

export function EditorHeader({
  id,
  what,
  steps,
  title,
  middle,
  tools,
  onSearch,
  children,
}: {
  id: string;
  // one word for the kind of file
  what: string;
  // absent while the file is being opened
  steps: Steps | null;
  // in place of the name, where the page itself shows that
  title?: ReactNode;
  // what the pointer does, where there is room
  middle?: ReactNode;
  tools?: ReactNode;
  // opens the list of all actions
  onSearch?: () => void;
  // the export button, which needs an open file
  children: ReactNode;
}) {
  const saved = steps ? "Saved on this device" : "Opening";
  return (
    <header
      data-chrome
      className={cn(
        "z-(--z-panel) grid h-12 shrink-0 grid-cols-[1fr_auto] items-center gap-2 border-border border-b bg-surface px-2",
        middle && "lg:grid-cols-[1fr_auto_1fr]",
      )}
    >
      <div className="flex min-w-0 items-center gap-1">
        <Tooltip label="All designs">
          <Button asChild variant="ghost" size="icon" aria-label="All designs">
            <Link href="/app">
              <ChevronLeft {...icon} />
            </Link>
          </Button>
        </Tooltip>
        {title ?? <Title id={id} what={what} />}
        <span title={saved} className="flex shrink-0 items-center gap-1.5 text-fg-subtle text-xs">
          <span
            aria-hidden
            className={cn("size-1.5 rounded-full", steps ? "bg-success" : "bg-fg-subtle")}
          />
          <span className="max-xl:sr-only">{saved}</span>
        </span>
      </div>
      {middle && <div className="max-lg:hidden">{middle}</div>}
      <div className="flex items-center justify-end gap-1">
        {tools}
        {onSearch && (
          <Tooltip label="Actions" keys="Mod K">
            <button
              type="button"
              aria-label="Search actions"
              onClick={onSearch}
              className={cn(iconBtn, "max-lg:hidden")}
            >
              <Command {...icon} />
            </button>
          </Tooltip>
        )}
        <StepButtons steps={steps} />
        <div className="mx-1 max-xl:hidden">
          <ModeSwitch />
        </div>
        {children}
      </div>
    </header>
  );
}

const never = () => () => {};
const none = () => 0;
function StepButtons({ steps }: { steps: Steps | null }) {
  const get = steps?.getVersion ?? none;
  useSyncExternalStore(steps?.subscribe ?? never, get, get);
  return (
    <>
      <Tooltip label="Undo" keys="Mod Z">
        <button
          type="button"
          aria-label="Undo"
          data-anim="undo"
          disabled={!steps?.canUndo()}
          onClick={() => steps?.undo()}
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
          disabled={!steps?.canRedo()}
          onClick={() => steps?.redo()}
          className={cn(iconBtn, "anim")}
        >
          <Redo2 {...icon} />
        </button>
      </Tooltip>
    </>
  );
}

function Title({ id, what }: { id: string; what: string }) {
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const title = docs.find((d) => d.id === id)?.title ?? `Untitled ${what}`;
  return (
    <>
      <h1 className="sr-only">{title}</h1>
      <input
        aria-label={`${what[0]!.toUpperCase()}${what.slice(1)} title`}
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
