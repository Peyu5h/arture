import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@arture/ui";
import type { MouseEvent, ReactNode } from "react";
import { CommandItems } from "@/components/command-items";
import { command } from "./commands";
import { NAME_FIELD } from "./panel/layer-row";
import type { Session } from "./session";

export const LAYER_ACTIONS = [
  "rename",
  "duplicate",
  "?swap-picture",
  "choose-layer",
  "-",
  "forward",
  "backward",
  "clip",
  "-",
  "?mask",
  "?mask-flip",
  "?mask-off",
  "?mask-remove",
  "-",
  "flatten",
  "merge",
  "merge-all",
  "-",
  "remove",
];
export const PICTURE_ACTIONS = [
  "?lift",
  "?cut",
  "?clear",
  "?others",
  "?none",
  "-",
  "copy",
  "fill",
  "all",
  "?again",
  "-",
  "?mask",
  "?duplicate",
  "?merge",
  "?remove",
];

// what a right click offers
export function PhotoMenu({
  s,
  label,
  ids,
  onAim,
  children,
}: {
  s: Session;
  label: string;
  ids: readonly string[];
  // before it opens, to choose what is under the pointer
  onAim?: (e: MouseEvent) => void;
  children: ReactNode;
}) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild onContextMenuCapture={onAim}>
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent
        aria-label={label}
        className="min-w-60"
        // the field for a name opened meanwhile
        onCloseAutoFocus={(e) => {
          if (!s.naming) return;
          e.preventDefault();
          document.getElementById(NAME_FIELD)?.focus();
        }}
      >
        <CommandItems ctx={s} find={command} ids={ids} />
      </ContextMenuContent>
    </ContextMenu>
  );
}
