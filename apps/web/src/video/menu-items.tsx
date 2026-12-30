import {
  ContextMenuItem,
  ContextMenuSeparator,
  type MenuItem,
  type MenuSeparator,
} from "@arture/ui";
import { keyLabel } from "@/editor/key-label";
import { type Ctx, command } from "./commands";

// commands by name with lines between them; one that starts with ? is left out while it cannot run
export function MenuItems({
  ctx,
  ids,
  Item = ContextMenuItem,
  Line = ContextMenuSeparator,
}: {
  ctx: Ctx;
  ids: readonly string[];
  // the parts of the menu it is in, a right click one unless said
  Item?: typeof ContextMenuItem | typeof MenuItem;
  Line?: typeof ContextMenuSeparator | typeof MenuSeparator;
}) {
  const ready = (id: string) => command(id).when?.(ctx) ?? true;
  const shown = ids
    .filter((id) => !id.startsWith("?") || ready(id.slice(1)))
    .filter((id, i, all) => id !== "-" || (i > 0 && all[i - 1] !== "-"));
  return shown.map((name, i) => {
    // biome-ignore lint/suspicious/noArrayIndexKey: separators have no identity
    if (name === "-") return <Line key={i} />;
    const cmd = command(name.replace("?", ""));
    return (
      <Item
        key={cmd.id}
        disabled={!ready(cmd.id)}
        variant={cmd.danger ? "danger" : "default"}
        shortcut={keyLabel(cmd.keys) ?? ""}
        onSelect={() => cmd.run(ctx)}
      >
        {cmd.icon && <cmd.icon strokeWidth={1.5} absoluteStrokeWidth />}
        {cmd.name?.(ctx) ?? cmd.label}
      </Item>
    );
  });
}
