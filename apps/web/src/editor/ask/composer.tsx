"use client";

import type { Engine } from "@arture/engine";
import { ContextChip, PromptInput } from "@arture/ui/agent";
import { Layers, Zap } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

// the message box; the chip says what the next request applies to and follows the selection live
export function Composer({
  engine,
  busy,
  offline,
  onSend,
  onStop,
  onTyping,
  canInstant,
}: {
  engine: Engine;
  busy: boolean;
  offline: boolean;
  onSend: (text: string) => boolean;
  onStop: () => void;
  onTyping: (typing: boolean) => void;
  canInstant: (text: string) => boolean;
}) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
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
  const quick = !!draft && canInstant(draft);
  const typing = (d: string, f: boolean) => onTyping(f && d.trim() !== "");
  return (
    <PromptInput
      value={draft}
      onChange={(v) => {
        setDraft(v);
        typing(v, focused);
      }}
      onFocusChange={(f) => {
        setFocused(f);
        typing(draft, f);
      }}
      onSubmit={() => {
        if (!onSend(draft)) return;
        setDraft("");
        onTyping(false);
      }}
      onStop={onStop}
      running={busy && !quick}
      disabled={!draft.trim() || (offline && !quick)}
      placeholder={scope ? "Ask for a change to the selection" : "Describe what to make or change"}
      chips={
        <ContextChip
          icon={<Layers size={11} strokeWidth={1.5} />}
          label={scope ?? "Whole page"}
          title={scope ? `Arture edits ${scope}` : "Arture edits the whole page"}
          onClear={scope ? () => engine.select([]) : undefined}
        />
      }
      hint={
        quick ? (
          <span className="flex items-center gap-1">
            <Zap size={11} strokeWidth={1.5} />
            Runs instantly, no AI needed
          </span>
        ) : draft ? (
          "Enter to send, Shift Enter for a new line"
        ) : null
      }
    />
  );
}
