import {
  ContextMenuItem,
  ContextMenuSeparator,
  type MenuItem,
  type MenuSeparator,
} from "@arture/ui";
import { keyLabel } from "@/editor/key-label";
import { type Command, ready } from "@/lib/command";

// commands by name with lines between them; one that starts with ? is left out while it cannot run
export function CommandItems<C>({
  ctx,
  find,
  ids,
  Item = ContextMenuItem,
  Line = ContextMenuSeparator,
}: {
  ctx: C;
  find: (id: string) => Command<C>;
  ids: readonly string[];
  // the parts of the menu it is in, a right click one unless said
  Item?: typeof ContextMenuItem | typeof MenuItem;
  Line?: typeof ContextMenuSeparator | typeof MenuSeparator;
}) {
  const shown = ids
    .filter((id) => !id.startsWith("?") || ready(ctx, find(id.slice(1))))
    .filter((id, i, all) => id !== "-" || (i > 0 && i < all.length - 1 && all[i - 1] !== "-"));
  return shown.map((name, i) => {
    // biome-ignore lint/suspicious/noArrayIndexKey: separators have no identity
    if (name === "-") return <Line key={i} />;
    const cmd = find(name.replace("?", ""));
    return (
      <Item
        key={cmd.id}
        disabled={!ready(ctx, cmd)}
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
