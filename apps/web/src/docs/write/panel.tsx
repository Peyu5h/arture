import { cn } from "@arture/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { chip, ic } from "../ui/use-editor";
import type { Wish } from "./ask";
import { type Choice, choices, type Facts, type List } from "./choices";

const LIST = "doc-write-list";
const ASK = {
  change: "Tell Arture what to change",
  new: "Tell Arture what to write",
  tone: "Find a tone",
  translate: "Find or type a language",
};

// says what Arture should do, by a line of words or a choice from the list
export function Panel({
  facts,
  onWish,
  onClose,
}: {
  facts: Facts;
  onWish: (w: Wish) => void;
  onClose: () => void;
}) {
  const [list, setList] = useState<List | null>(null);
  const [typed, setTyped] = useState("");
  const [on, setOn] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const found = choices(facts, list, typed);
  const at = Math.min(on, Math.max(0, found.length - 1));
  const current = found[at]?.id;
  useEffect(() => input.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (current)
      document.getElementById(`${LIST}-${current}`)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  const go = (to: List | null) => {
    setList(to);
    setTyped("");
    setOn(0);
    input.current?.focus({ preventScroll: true });
  };
  const pick = (c: Choice) => (typeof c.does === "string" ? go(c.does) : onWish(c.does));
  const key = (e: React.KeyboardEvent) => {
    const choice = found[at];
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") list ? go(null) : onClose();
    else if (e.key === "Backspace" && list && !typed) go(null);
    else if (e.key === "ArrowDown" && found.length) setOn((at + 1) % found.length);
    else if (e.key === "ArrowUp" && found.length) setOn((at - 1 + found.length) % found.length);
    else if (e.key === "Enter") choice && pick(choice);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  return (
    <>
      <div className="flex items-center gap-1 border-border border-b px-1">
        {list && (
          <button type="button" aria-label="Back" onClick={() => go(null)} className={chip}>
            <ChevronLeft {...ic} />
          </button>
        )}
        <input
          ref={input}
          role="combobox"
          aria-label={ASK[list ?? facts.mode]}
          aria-expanded
          aria-controls={LIST}
          aria-activedescendant={current && `${LIST}-${current}`}
          autoComplete="off"
          maxLength={2000}
          value={typed}
          onChange={(e) => {
            setTyped(e.target.value);
            setOn(0);
          }}
          onKeyDown={key}
          placeholder={ASK[list ?? facts.mode]}
          className="h-9 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-fg-subtle max-md:text-base"
        />
      </div>
      <div
        id={LIST}
        role="listbox"
        aria-label="What Arture can do"
        className="doc-write-list overflow-y-auto p-1"
      >
        {found.map((c, i) => (
          // biome-ignore lint/a11y/useKeyWithClickEvents: the keys are answered in the field above
          <div
            key={c.id}
            id={`${LIST}-${c.id}`}
            role="option"
            tabIndex={-1}
            aria-selected={i === at}
            onMouseDown={(e) => e.preventDefault()}
            onMouseMove={() => i !== at && setOn(i)}
            onClick={() => pick(c)}
            className={cn(
              "flex h-8 items-center gap-2.5 rounded-sm px-2 text-fg-muted active:bg-surface-active max-md:h-10",
              i === at && "bg-surface-hover text-fg",
            )}
          >
            {c.Icon && <c.Icon {...ic} className="shrink-0" />}
            <span className="truncate text-fg">{c.label}</span>
            {typeof c.does === "string" && (
              <ChevronRight {...ic} size={13} className="ml-auto shrink-0 text-fg-subtle" />
            )}
          </div>
        ))}
      </div>
      {!found.length && (
        <p className="px-3 pb-2.5 text-fg-muted text-sm">
          {list ? "No tone called that" : "Type a line, or name the page, to begin"}
        </p>
      )}
    </>
  );
}
