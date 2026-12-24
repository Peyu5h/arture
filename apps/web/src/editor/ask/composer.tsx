"use client";

import type { Engine } from "@arture/engine";
import { ContextChip, PromptInput } from "@arture/ui/agent";
import { Layers, Zap } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

// the message box; the chip says what the next request applies to and follows the selection live
export function Composer({
  engine,
  focus,
  begin,
  busy,
  offline,
  onSend,
  onStop,
  onTyping,
  canInstant,
}: {
  engine: Engine;
  focus: number;
  // the start of a message somebody else has the words for
  begin: { text: string } | undefined;
  busy: boolean;
  offline: boolean;
  onSend: (text: string) => boolean;
  onStop: () => void;
  onTyping: (typing: boolean) => void;
  canInstant: (text: string) => boolean;
}) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (begin) setDraft(begin.text);
  }, [begin]);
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
      focus={focus}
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
      placeholder={
        busy
          ? "Add the next change, it runs after this one"
          : scope
            ? "Ask for a change to the selection"
            : "Describe a design or a change"
      }
    >
      <ContextChip
        icon={<Layers size={13} strokeWidth={1.5} className="shrink-0" />}
        label={scope ?? "Whole page"}
        title={scope ? `Arture edits ${scope}` : "Arture edits the whole page"}
        onClear={scope ? () => engine.select([]) : undefined}
      />
      {quick && (
        <span className="flex shrink-0 items-center gap-1 text-fg-subtle text-xs">
          <Zap size={12} strokeWidth={1.5} />
          Instant
        </span>
      )}
    </PromptInput>
  );
}
