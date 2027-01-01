import { cn, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@arture/ui";
import { ChevronRight, EyeOff, MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { iconBtn } from "@/editor/toolbar";

export type Act = { label: string; run: () => void; danger?: boolean };

// a row that unfolds, with its handle before it and what can be done with it behind
export function Row({
  title,
  note,
  open,
  onToggle,
  handle,
  acts,
  hidden,
  strong,
}: {
  title: string;
  note?: string;
  open: boolean;
  onToggle: () => void;
  handle?: ReactNode;
  acts?: Act[];
  hidden?: boolean;
  strong?: boolean;
}) {
  return (
    <div className="group flex min-h-9 items-center pr-1.5">
      {handle ?? <span className="w-6 shrink-0" />}
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-1.5 self-stretch rounded-sm text-left text-sm focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
          hidden && "text-fg-subtle",
        )}
      >
        <ChevronRight
          size={14}
          strokeWidth={1.5}
          aria-hidden
          className={cn("shrink-0 text-fg-subtle transition-transform", open && "rotate-90")}
        />
        <span className={cn("truncate", strong && "font-medium")}>{title}</span>
        {note && <span className="truncate text-fg-subtle text-xs">{note}</span>}
        {hidden && <EyeOff size={13} strokeWidth={1.5} aria-label="Not on the page" />}
      </button>
      {acts && (
        <Menu>
          <MenuTrigger asChild>
            <button type="button" aria-label={`More for ${title}`} className={iconBtn}>
              <MoreHorizontal size={15} strokeWidth={1.5} aria-hidden />
            </button>
          </MenuTrigger>
          <MenuContent align="end">
            {acts.map((a) => (
              <div key={a.label}>
                {a.danger && <MenuSeparator />}
                <MenuItem variant={a.danger ? "danger" : undefined} onSelect={a.run}>
                  {a.label}
                </MenuItem>
              </div>
            ))}
          </MenuContent>
        </Menu>
      )}
    </div>
  );
}
