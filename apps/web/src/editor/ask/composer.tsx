"use client";

import type { Engine } from "@arture/engine";
import { Button } from "@arture/ui";
import { ArrowUp, Layers, Square, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

// the message box; the chip says what the next request applies to and follows the selection live
export function Composer({
  engine,
  busy,
  offline,
  onSend,
  onStop,
  canInstant,
}: {
  engine: Engine;
  busy: boolean;
  offline: boolean;
  onSend: (text: string) => boolean;
  onStop: () => void;
  canInstant: (text: string) => boolean;
}) {
  const [draft, setDraft] = useState("");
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
  const scope = first
    ? `${first.name || first.type}${sel.length > 1 ? ` +${sel.length - 1}` : ""}`
    : null;
  const submit = () => {
    if (onSend(draft)) setDraft("");
  };
  return (
    <form
      className="shrink-0 p-2"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="rounded-md border border-border bg-bg transition-colors duration-(--duration-fast) focus-within:border-border-strong">
        <div className="flex items-center gap-1 px-2 pt-2">
          <span
            title={scope ? `Arture edits ${scope}` : "Arture edits the whole page"}
            className="flex h-5 max-w-full items-center gap-1 rounded-sm bg-surface-hover pr-1 pl-1.5 text-2xs text-fg-muted"
          >
            <Layers size={11} strokeWidth={1.5} />
            <span className="truncate">{scope ?? "Whole page"}</span>
            {scope && (
              <button
                type="button"
                aria-label="Clear selection"
                onClick={() => engine.select([])}
                className="grid size-3.5 place-items-center rounded-sm hover:bg-surface-active hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X size={10} strokeWidth={1.5} />
              </button>
            )}
          </span>
        </div>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          rows={2}
          placeholder={
            scope ? "Ask for a change to the selection" : "Describe what to make or change"
          }
          aria-label="Message Arture"
          className="block max-h-40 min-h-10 w-full resize-none bg-transparent px-2.5 py-1.5 text-sm outline-none placeholder:text-fg-muted"
        />
        <div className="flex items-center justify-between gap-2 px-2 pb-2">
          <span className="truncate text-2xs text-fg-subtle">
            {draft && canInstant(draft) ? "Runs instantly, no AI needed" : "Enter to send"}
          </span>
          {busy && !canInstant(draft) ? (
            <Button
              type="button"
              size="icon"
              variant="secondary"
              aria-label="Stop"
              onClick={onStop}
            >
              <Square {...icon} />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              variant="primary"
              aria-label="Send"
              disabled={!draft.trim() || (offline && !canInstant(draft))}
            >
              <ArrowUp {...icon} />
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
