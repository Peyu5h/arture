import {
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPalette,
} from "@arture/ui";
import { Keyboard } from "lucide-react";
import { keyLabel } from "@/editor/key-label";
import { type Command, ready } from "@/lib/command";

// every command that can run now, found by its name
export function CommandSearch<C>({
  ctx,
  commands,
  groups,
  open,
  onOpenChange,
  onKeys,
}: {
  ctx: C | null;
  commands: readonly Command<C>[];
  groups: readonly string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // shows the keyboard shortcuts
  onKeys: () => void;
}) {
  return (
    <CommandPalette open={open} onOpenChange={onOpenChange} label="Commands">
      <CommandInput placeholder="Search actions" />
      <CommandList>
        <CommandEmpty>No matching action.</CommandEmpty>
        {ctx &&
          groups.map((g) => {
            const items = commands.filter((c) => c.group === g && ready(ctx, c));
            return items.length ? (
              <CommandGroup key={g} heading={g}>
                {items.map((cmd) => (
                  <CommandItem
                    key={cmd.id}
                    value={`${cmd.name?.(ctx) ?? ""} ${cmd.label} ${cmd.group}`}
                    onSelect={() => {
                      onOpenChange(false);
                      cmd.run(ctx);
                    }}
                  >
                    {cmd.icon && <cmd.icon strokeWidth={1.5} absoluteStrokeWidth />}
                    {cmd.name?.(ctx) ?? cmd.label}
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
        <CommandGroup heading="Help">
          <CommandItem
            value="Keyboard shortcuts Help"
            onSelect={() => {
              onOpenChange(false);
              onKeys();
            }}
          >
            <Keyboard strokeWidth={1.5} absoluteStrokeWidth />
            Keyboard shortcuts
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandPalette>
  );
}
