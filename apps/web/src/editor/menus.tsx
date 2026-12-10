"use client";

import {
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPalette,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
} from "@arture/ui";
import { Ellipsis } from "lucide-react";
import type { ReactNode } from "react";
import { COMMANDS, type Command, type Ctx, command, keyLabel } from "./commands";

const ready = (c: Ctx, cmd: Command) => cmd.when?.(c) ?? true;
const ic = { strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

// ids in menu order; "-" is a separator, and runs of separators collapse
const WITH_SELECTION =
  "copy cut paste duplicate - group ungroup - front forward backward back - lock hide - delete";
const EMPTY_CANVAS = "paste select-all - page-add page-duplicate - zoom-fit zoom-100";

function list(c: Ctx, ids: string): (Command | null)[] {
  const out: (Command | null)[] = [];
  for (const id of ids.split(" ")) {
    if (id === "-") {
      if (out.length && out[out.length - 1] !== null) out.push(null);
      continue;
    }
    const cmd = command(id);
    if (ready(c, cmd)) out.push(cmd);
  }
  if (out[out.length - 1] === null) out.pop();
  return out;
}

export function CanvasMenu({ ctx, children }: { ctx: Ctx | null; children: ReactNode }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      {ctx && (
        <ContextMenuContent aria-label="Canvas actions">
          {list(ctx, ctx.engine.selected.length ? WITH_SELECTION : EMPTY_CANVAS).map((cmd, i) =>
            cmd ? (
              <ContextMenuItem
                key={cmd.id}
                variant={cmd.danger ? "danger" : "default"}
                shortcut={keyLabel(cmd.keys)}
                onSelect={() => cmd.run(ctx)}
              >
                {cmd.icon && <cmd.icon {...ic} />}
                {cmd.label}
              </ContextMenuItem>
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: separators have no identity
              <ContextMenuSeparator key={i} />
            ),
          )}
        </ContextMenuContent>
      )}
    </ContextMenu>
  );
}

const ALIGN = [
  "align-left",
  "align-center",
  "align-right",
  "align-top",
  "align-middle",
  "align-bottom",
];
const MORE = "group ungroup - front forward backward back - lock hide - copy paste";

// the context bar keeps the common edits; position and order live here
export function MoreMenu({ ctx, className }: { ctx: Ctx; className: string }) {
  const many = ctx.engine.selected.length >= 3;
  return (
    <Menu>
      <MenuTrigger aria-label="More actions" className={className}>
        <Ellipsis size={15} {...ic} />
      </MenuTrigger>
      <MenuContent align="end" className="min-w-60 whitespace-nowrap">
        <MenuLabel>
          {ctx.engine.selected.length > 1 ? "Align to selection" : "Align to page"}
        </MenuLabel>
        <div className="grid grid-cols-6 gap-0.5 px-1 pb-1">
          {[...ALIGN, ...(many ? ["distribute-x", "distribute-y"] : [])].map((id) => {
            const cmd = command(id);
            const Icon = cmd.icon!;
            return (
              <MenuItem
                key={id}
                aria-label={cmd.label}
                title={`${cmd.label}  ${keyLabel(cmd.keys)}`}
                className="justify-center px-0"
                onSelect={() => cmd.run(ctx)}
              >
                <Icon {...ic} />
              </MenuItem>
            );
          })}
        </div>
        <MenuSeparator />
        {list(ctx, MORE).map((cmd, i) =>
          cmd ? (
            <MenuItem key={cmd.id} shortcut={keyLabel(cmd.keys)} onSelect={() => cmd.run(ctx)}>
              {cmd.icon && <cmd.icon {...ic} />}
              {cmd.label}
            </MenuItem>
          ) : (
            // biome-ignore lint/suspicious/noArrayIndexKey: separators have no identity
            <MenuSeparator key={i} />
          ),
        )}
      </MenuContent>
    </Menu>
  );
}

const GROUPS = ["Edit", "Arrange", "Align", "Page", "View"] as const;

export function Palette({
  ctx,
  open,
  onOpenChange,
}: {
  ctx: Ctx | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <CommandPalette open={open} onOpenChange={onOpenChange} label="Commands">
      <CommandInput placeholder="Search actions" />
      <CommandList>
        <CommandEmpty>No matching action.</CommandEmpty>
        {ctx &&
          GROUPS.map((g) => {
            const items = COMMANDS.filter((c) => c.group === g && ready(ctx, c));
            return items.length ? (
              <CommandGroup key={g} heading={g}>
                {items.map((cmd) => (
                  <CommandItem
                    key={cmd.id}
                    value={`${cmd.label} ${cmd.group}`}
                    onSelect={() => {
                      onOpenChange(false);
                      cmd.run(ctx);
                    }}
                  >
                    {cmd.icon && <cmd.icon {...ic} />}
                    {cmd.label}
                    {cmd.keys && (
                      <span className="ml-auto pl-4 font-mono text-2xs text-fg-subtle">
                        {keyLabel(cmd.keys)}
                      </span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null;
          })}
      </CommandList>
    </CommandPalette>
  );
}
