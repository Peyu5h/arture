import { cn, Menu, MenuContent, MenuItem, MenuTrigger, Tooltip } from "@arture/ui";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { Fragment, type ReactNode, useRef } from "react";
import { keyLabel } from "@/editor/key-label";
import { iconBtn } from "@/editor/toolbar";

export type ToolItem<T extends string> = {
  id: T;
  label: string;
  key?: string;
  Icon: LucideIcon;
};
const ic = { size: 17, strokeWidth: 1.25, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const ON = "bg-accent text-accent-fg hover:bg-accent-hover";

// the tools under the header, where that has no room for them
export const ToolRow = ({ children }: { children: ReactNode }) => (
  <div className="flex h-10 shrink-0 items-center overflow-x-auto border-border border-b bg-surface px-2 [scrollbar-width:none]">
    {children}
  </div>
);

// what the pointer does. tools that belong together share a place, which shows the last one used
export function Tools<T extends string>({
  places,
  tool,
  onUse,
  children,
}: {
  places: readonly (readonly ToolItem<T>[])[];
  tool: T;
  onUse: (id: T) => void;
  children?: ReactNode;
}) {
  const used = useRef(new Map<number, T>());
  return (
    <div role="toolbar" aria-label="Tools" className="flex items-center gap-0.5">
      {places.map((all, i) => {
        if (all.some((t) => t.id === tool)) used.current.set(i, tool);
        const shown = all.find((t) => t.id === used.current.get(i)) ?? all[0]!;
        const on = shown.id === tool;
        return (
          <Fragment key={all[0]!.id}>
            <Tooltip label={shown.label} {...(shown.key && { keys: shown.key })}>
              <button
                type="button"
                aria-label={shown.label}
                aria-pressed={on}
                onClick={() => onUse(shown.id)}
                className={cn(iconBtn, "shrink-0", on && ON)}
              >
                <shown.Icon {...ic} />
              </button>
            </Tooltip>
            {all.length > 1 && (
              <Menu modal={false}>
                <MenuTrigger
                  aria-label={`More like ${shown.label.toLowerCase()}`}
                  className="-ml-0.5 grid h-8 w-3.5 shrink-0 place-items-center pointer-coarse:w-7 rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-surface-active"
                >
                  <ChevronDown size={10} strokeWidth={1.5} aria-hidden />
                </MenuTrigger>
                <MenuContent align="start">
                  {all.map(({ id, label, key, Icon }) => (
                    <MenuItem
                      key={id}
                      shortcut={keyLabel(key) ?? ""}
                      onSelect={() => onUse(id)}
                      className={cn(id === tool && "bg-surface-active")}
                    >
                      <Icon {...ic} />
                      {label}
                    </MenuItem>
                  ))}
                </MenuContent>
              </Menu>
            )}
          </Fragment>
        );
      })}
      {children}
    </div>
  );
}
