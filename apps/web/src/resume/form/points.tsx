import { Plus } from "lucide-react";
import { type ClipboardEvent, type KeyboardEvent, useRef } from "react";
import { AREA } from "./field";

const BULLET = /^\s*(?:[•●▪◦*-]|\d+[.)])\s+/;

// short points, one box each. enter begins the next, backspace in an empty one takes it away,
// and a pasted list becomes as many as it has lines
export function Points({
  points,
  onChange,
}: {
  points: readonly string[];
  // as is for letters typed into the same box
  onChange: (points: string[], as?: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const all = points.length ? points : [""];
  const focus = (i: number, end = true) =>
    requestAnimationFrame(() => {
      const el = box.current?.querySelectorAll("textarea")[i];
      el?.focus();
      const at = end ? el!.value.length : 0;
      el?.setSelectionRange(at, at);
    });
  const key = (e: KeyboardEvent<HTMLTextAreaElement>, i: number) => {
    const { selectionStart: at, selectionEnd: to, value } = e.currentTarget;
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onChange(all.toSpliced(i, 1, value.slice(0, at).trimEnd(), value.slice(to).trimStart()));
      focus(i + 1, false);
    } else if (e.key === "Backspace" && at === 0 && to === 0 && all.length > 1) {
      e.preventDefault();
      const before = all[i - 1];
      if (before === undefined) return void (value || onChange(all.toSpliced(0, 1)));
      onChange(all.toSpliced(i - 1, 2, value ? `${before} ${value}`.trim() : before));
      focus(i - 1);
    } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      const next = i + (e.key === "ArrowUp" ? -1 : 1);
      if (next < 0 || next >= all.length) return;
      e.preventDefault();
      onChange(all.toSpliced(i, 1).toSpliced(next, 0, value));
      focus(next);
    }
  };
  const paste = (e: ClipboardEvent<HTMLTextAreaElement>, i: number) => {
    const lines = e.clipboardData
      .getData("text/plain")
      .split(/\r?\n/)
      .map((l) => l.replace(BULLET, "").trim())
      .filter(Boolean);
    if (lines.length < 2) return;
    e.preventDefault();
    const { selectionStart: at, selectionEnd: to, value } = e.currentTarget;
    lines[0] = value.slice(0, at) + lines[0];
    lines[lines.length - 1] += value.slice(to);
    onChange(all.toSpliced(i, 1, ...lines));
    focus(i + lines.length - 1);
  };
  return (
    <fieldset>
      <legend className="mb-1 text-fg-muted text-xs">What you did, and what came of it</legend>
      <div ref={box} className="space-y-1.5">
        {all.map((p, i) => (
          <textarea
            // biome-ignore lint/suspicious/noArrayIndexKey: a point is its place in the list
            key={i}
            rows={1}
            value={p}
            data-field="points"
            data-point={i}
            aria-label={`Point ${i + 1}`}
            placeholder={i ? "Next point" : "Cut waiting times by a third with a new rota"}
            onChange={(e) => onChange(all.with(i, e.target.value.replace(/\n/g, " ")), `p${i}`)}
            onKeyDown={(e) => key(e, i)}
            onPaste={(e) => paste(e, i)}
            className={AREA}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          onChange([...all, ""]);
          focus(all.length);
        }}
        className="mt-1 flex h-7 items-center gap-1 rounded-sm px-1 text-fg-muted text-xs hover:text-fg"
      >
        <Plus size={13} strokeWidth={1.5} aria-hidden />
        Add a point
      </button>
    </fieldset>
  );
}
