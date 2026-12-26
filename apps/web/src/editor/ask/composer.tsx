"use client";

import type { Engine } from "@arture/engine";
import { Layers } from "lucide-react";
import { useSyncExternalStore } from "react";
import { nameOf } from "../name-of";
import { MessageBox, type MessageBoxProps } from "./message-box";

// the chip says what the next request applies to and follows the selection live
export function Composer({
  engine,
  ...box
}: { engine: Engine } & Omit<MessageBoxProps, "placeholder" | "chip">) {
  const sel = useSyncExternalStore(
    (l) => {
      const off = engine.onSelect(l);
      return () => {
        off();
      };
    },
    () => engine.selected,
    () => engine.selected,
  );
  const first = sel[0] ? engine.store.get(sel[0]) : undefined;
  const scope = first ? `${nameOf(first)}${sel.length > 1 ? ` +${sel.length - 1}` : ""}` : null;
  return (
    <MessageBox
      {...box}
      placeholder={scope ? "Ask for a change to the selection" : "Describe a design or a change"}
      chip={{
        icon: <Layers size={13} strokeWidth={1.5} className="shrink-0" />,
        label: scope ?? "Whole page",
        title: scope ? `Arture edits ${scope}` : "Arture edits the whole page",
        onClear: scope ? () => engine.select([]) : undefined,
      }}
    />
  );
}
