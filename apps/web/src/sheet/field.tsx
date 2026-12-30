import { cn } from "@arture/ui";
import { type CSSProperties, type RefObject, useLayoutEffect } from "react";
import { marked, type Where } from "./editing";
import { onFieldKey } from "./field-keys";
import type { Session } from "./session";
import { useAll } from "./use-session";

// where words are typed: a plain field under which the same words stand in colour, a tone for
// every area a formula reads
export function Field({
  s,
  where,
  field,
  shown,
  label,
  className,
  style,
  onKey,
}: {
  s: Session;
  where: Where;
  field: RefObject<HTMLTextAreaElement | null>;
  // what stands in it while nothing is typed
  shown: string;
  label: string;
  className?: string;
  style?: CSSProperties;
  onKey?: (e: KeyboardEvent) => boolean;
}) {
  useAll(s);
  const { editing } = s;
  const o = editing.open;
  const text = o?.text ?? shown;
  const { moved } = editing;
  const here = o?.where === where;
  const listed = here && editing.help && "list" in editing.help;

  // biome-ignore lint/correctness/useExhaustiveDependencies: the caret is put back when it was moved from outside
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    if (el.value !== text) el.value = text;
    if (here && o) el.setSelectionRange(o.from, o.to);
  }, [text, moved, here]);

  const type = (el: HTMLTextAreaElement) => {
    if (!s.editing.open) s.editing.begin(where, el.value);
    s.editing.type(el.value, el.selectionStart, el.selectionEnd);
  };
  return (
    <div className={cn("relative", className)} style={style}>
      <div aria-hidden className="pointer-events-none whitespace-pre-wrap break-words">
        {o && marked(text).length
          ? marked(text).map(({ token, tone }) => (
              <span
                key={token.at}
                style={tone === null ? undefined : { color: `var(--tone-${tone})` }}
                className={cn(token.kind === "text" && "text-fg-muted")}
              >
                {token.text}
              </span>
            ))
          : text}
        {"\u200b"}
      </div>
      <textarea
        ref={field}
        rows={1}
        aria-label={label}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        defaultValue={text}
        aria-autocomplete="list"
        aria-controls={listed ? "sheet-functions" : undefined}
        onInput={(e) => type(e.currentTarget)}
        onSelect={(e) => {
          const el = e.currentTarget;
          if (o?.where === where && el.value === o.text)
            editing.caret(el.selectionStart, el.selectionEnd);
        }}
        onFocus={() => editing.switch(where)}
        onKeyDown={(e) => {
          const took = editing.open ? onFieldKey(s, e.nativeEvent) : onKey?.(e.nativeEvent);
          if (!took) return;
          e.preventDefault();
          e.stopPropagation();
        }}
        className="absolute inset-0 size-full resize-none overflow-hidden whitespace-pre-wrap break-words bg-transparent text-transparent caret-fg outline-none"
        style={{ padding: "inherit" }}
      />
    </div>
  );
}
