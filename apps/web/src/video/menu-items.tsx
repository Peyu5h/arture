import { ContextMenuItem, ContextMenuSeparator } from "@arture/ui";
import { type Ctx, command } from "./commands";
import { keyLabel } from "./keys";

// commands by name with lines between them; one that starts with ? is left out while it cannot run
export function MenuItems({ ctx, ids }: { ctx: Ctx; ids: readonly string[] }) {
  const ready = (id: string) => command(id).when?.(ctx) ?? true;
  const shown = ids
    .filter((id) => !id.startsWith("?") || ready(id.slice(1)))
    .filter((id, i, all) => id !== "-" || (i > 0 && all[i - 1] !== "-"));
  return shown.map((name, i) => {
    // biome-ignore lint/suspicious/noArrayIndexKey: separators have no identity
    if (name === "-") return <ContextMenuSeparator key={i} />;
    const cmd = command(name.replace("?", ""));
    return (
      <ContextMenuItem
        key={cmd.id}
        disabled={!ready(cmd.id)}
        variant={cmd.danger ? "danger" : "default"}
        shortcut={keyLabel(cmd.keys) ?? ""}
        onSelect={() => cmd.run(ctx)}
      >
        {cmd.icon && <cmd.icon strokeWidth={1.5} absoluteStrokeWidth />}
        {cmd.name?.(ctx) ?? cmd.label}
      </ContextMenuItem>
    );
  });
}
