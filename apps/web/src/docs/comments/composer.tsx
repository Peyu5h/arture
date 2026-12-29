import { Button } from "@arture/ui";
import { useEffect, useRef, useState } from "react";

const MOST = 4000;

// a box that grows with what is written. enter sends, shift and enter begins a new line
export function Composer({
  label,
  send,
  open = false,
  onSend,
  onCancel,
}: {
  label: string;
  send: string;
  // there from the start, with the caret in it
  open?: boolean;
  onSend: (text: string) => void;
  onCancel?: () => void;
}) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (open) box.current?.focus({ preventScroll: true });
  }, [open]);
  const go = () => {
    const said = text.trim();
    if (!said) return;
    onSend(said);
    setText("");
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
    >
      <textarea
        ref={box}
        rows={1}
        aria-label={label}
        placeholder={label}
        maxLength={MOST}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape") onCancel?.();
          else if (e.key === "Enter" && !e.shiftKey) go();
          else return;
          e.preventDefault();
          e.stopPropagation();
        }}
        className="doc-composer block w-full resize-none rounded-sm border border-border bg-bg px-2 py-1.5 text-sm outline-none placeholder:text-fg-subtle focus:border-border-control max-md:text-base"
      />
      {(open || text) && (
        <div className="mt-1.5 flex justify-end gap-1">
          {onCancel && (
            <Button type="button" size="xs" variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" size="xs" variant="primary" disabled={!text.trim()}>
            {send}
          </Button>
        </div>
      )}
    </form>
  );
}
