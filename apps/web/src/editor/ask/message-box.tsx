"use client";

import { ContextChip, PromptInput } from "@arture/ui/agent";
import { Zap } from "lucide-react";
import { type ComponentProps, useEffect, useState } from "react";

export type MessageBoxProps = {
  // goes up each time someone asks for the message box
  focus: number;
  // the start of a message somebody else has the words for
  begin?: { text: string } | undefined;
  busy: boolean;
  offline: boolean;
  placeholder: string;
  // what the next request applies to
  chip: ComponentProps<typeof ContextChip>;
  onSend: (text: string) => boolean;
  onStop: () => void;
  onTyping: (typing: boolean) => void;
  canInstant: (text: string) => boolean;
};

export function MessageBox({
  focus,
  begin,
  busy,
  offline,
  placeholder,
  chip,
  onSend,
  onStop,
  onTyping,
  canInstant,
}: MessageBoxProps) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (begin) setDraft(begin.text);
  }, [begin]);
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
      placeholder={busy ? "Add the next change, it runs after this one" : placeholder}
    >
      <ContextChip {...chip} />
      {quick && (
        <span className="flex shrink-0 items-center gap-1 text-fg-subtle text-xs">
          <Zap size={12} strokeWidth={1.5} />
          Instant
        </span>
      )}
    </PromptInput>
  );
}
