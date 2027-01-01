import { copySheet, moveSheet, removeSheet, rename, type Sheet } from "@arture/sheet";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  cn,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Tooltip,
  toast,
} from "@arture/ui";
import { List, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { icon, tool } from "./bar/icons";
import type { Session } from "./session";
import { useSteps } from "./use-session";

export function Tabs({ s, onLibrary }: { s: Session; onLibrary: () => void }) {
  useSteps(s);
  const [naming, setNaming] = useState<string | null>(null);
  const all = s.book.sheets;
  const shown = all.filter((x) => !x.hidden);
  const add = () => {
    const { sheet } = s;
    s.open(s.book.addSheet(undefined, sheet));
    s.focus();
  };
  return (
    <div className="flex min-w-0 items-center gap-0.5">
      <Tooltip label="New sheet" side="top">
        <button type="button" aria-label="New sheet" onClick={add} className={tool}>
          <Plus {...icon} />
        </button>
      </Tooltip>
      <Menu modal={false}>
        <Tooltip label="All sheets" side="top">
          <MenuTrigger aria-label="All sheets" className={tool}>
            <List {...icon} />
          </MenuTrigger>
        </Tooltip>
        <MenuContent align="start" side="top" className="max-h-80 w-52 overflow-y-auto">
          {all.map((x) => (
            <MenuItem
              key={x.id}
              onSelect={() => {
                if (x.hidden) s.book.edit(() => x.y.delete("hidden"));
                s.open(x.id);
              }}
            >
              <span className={cn("truncate", x.hidden && "text-fg-subtle")}>{x.name}</span>
              {x.hidden && <span className="ml-auto text-fg-subtle text-xs">hidden</span>}
            </MenuItem>
          ))}
          <MenuSeparator />
          <MenuItem onSelect={onLibrary}>From a template</MenuItem>
        </MenuContent>
      </Menu>
      <div
        role="tablist"
        aria-label="Sheets"
        className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]"
      >
        {shown.map((x, i) => (
          <Tab
            key={x.id}
            s={s}
            sheet={x}
            at={i}
            shown={shown}
            naming={naming === x.id}
            onName={(on) => setNaming(on ? x.id : null)}
          />
        ))}
      </div>
    </div>
  );
}

function Tab({
  s,
  sheet,
  at,
  shown,
  naming,
  onName,
}: {
  s: Session;
  sheet: Sheet;
  at: number;
  shown: Sheet[];
  naming: boolean;
  onName: (on: boolean) => void;
}) {
  const on = sheet.id === s.sheet.id;
  const el = useRef<HTMLButtonElement>(null);
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (on) el.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [on]);
  if (naming)
    return (
      <input
        // biome-ignore lint/a11y/noAutofocus: it was asked for
        autoFocus
        aria-label="Name of the sheet"
        defaultValue={sheet.name}
        maxLength={31}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={(e) => {
          onName(false);
          if (e.target.value === sheet.name) return;
          const why = rename(s.book, sheet, e.target.value);
          if (why) toast("That name does not work", { description: why });
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.value = sheet.name;
          if (e.key !== "Enter" && e.key !== "Escape") return;
          e.preventDefault();
          e.currentTarget.blur();
          s.focus();
        }}
        className="h-7 w-28 rounded-sm bg-surface px-2 text-sm outline-none ring-1 ring-ring"
      />
    );
  // the place among all of them, hidden ones too
  const place = (to: number) => s.book.sheets.indexOf(shown[to]!);
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <button
          ref={el}
          type="button"
          role="tab"
          aria-selected={on}
          tabIndex={on ? 0 : -1}
          draggable
          onDragStart={(e) => e.dataTransfer.setData("text/x-sheet", sheet.id)}
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes("text/x-sheet")) return;
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            setOver(false);
            const from = s.book.sheet(e.dataTransfer.getData("text/x-sheet"));
            if (from && from !== sheet) moveSheet(s.book, from, place(at));
          }}
          onClick={() => {
            s.open(sheet.id);
            s.focus();
          }}
          onDoubleClick={() => onName(true)}
          onKeyDown={(e) => {
            const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            const next = by && shown[at + by];
            if (next) {
              s.open(next.id);
              (e.currentTarget.parentElement!.children[at + by] as HTMLElement).focus();
            }
            if (e.key === "F2") onName(true);
          }}
          className={cn(
            "h-7 max-w-44 shrink-0 truncate rounded-sm px-2.5 text-sm transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
            on ? "bg-surface-active font-medium text-fg" : "text-fg-muted hover:bg-surface-hover",
            over && "shadow-[inset_2px_0_0_var(--selection)]",
          )}
        >
          {sheet.name}
        </button>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-44" onCloseAutoFocus={(e) => e.preventDefault()}>
        <ContextMenuItem onSelect={() => requestAnimationFrame(() => onName(true))}>
          Rename
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => s.open(copySheet(s.book, sheet))}>
          Duplicate
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem disabled={!at} onSelect={() => moveSheet(s.book, sheet, place(at - 1))}>
          Move left
        </ContextMenuItem>
        <ContextMenuItem
          disabled={at === shown.length - 1}
          onSelect={() => moveSheet(s.book, sheet, place(at + 1))}
        >
          Move right
        </ContextMenuItem>
        <ContextMenuItem
          disabled={shown.length < 2}
          onSelect={() => s.book.edit(() => sheet.y.set("hidden", true))}
        >
          Hide
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          variant="danger"
          disabled={shown.length < 2}
          onSelect={() => removeSheet(s.book, sheet)}
        >
          Delete
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
