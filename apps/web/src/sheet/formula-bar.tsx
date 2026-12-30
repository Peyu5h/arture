import { cellName, ERRORS, isError, readRef, rectName, refRect } from "@arture/sheet";
import { cn, Tooltip } from "@arture/ui";
import { Check, X } from "lucide-react";
import { useTheme } from "next-themes";
import { type CSSProperties, useRef } from "react";
import { Field } from "./field";
import type { Session } from "./session";
import { Suggestions } from "./suggestions";
import { useSteps } from "./use-session";
import { tones } from "./view/theme";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true };
const small =
  "grid size-6 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring disabled:invisible";

// where it is, what stands in it, and what went wrong with it
export function FormulaBar({ s }: { s: Session }) {
  useSteps(s);
  const field = useRef<HTMLTextAreaElement>(null);
  const dark = useTheme().resolvedTheme === "dark";
  const { sheet, sel, editing } = s;
  const o = editing.open;
  const at = o?.at ?? sel.at;
  const on = (o && s.book.sheet(o.sheet)) || sheet;
  const m = sheet.mergeAt(sel.at.r, sel.at.c);
  const one = sel.areas.length === 1 && (!m || s.area.r1 === m.r1);
  const name = o || !one ? cellName(at) : m ? cellName(at) : rectName(s.area);
  const v = on.value(at.r, at.c);
  const why = !o && isError(v) ? ERRORS[v.error] : undefined;
  return (
    <div
      style={Object.fromEntries(tones(dark).map((c, i) => [`--tone-${i}`, c])) as CSSProperties}
      className="relative z-(--z-panel) flex shrink-0 items-start border-border border-b bg-surface"
    >
      <NameBox key={name} s={s} name={name} />
      <div className="flex h-8 shrink-0 items-center gap-0.5 border-border border-l px-1 max-sm:hidden">
        <Tooltip label="Discard" keys="Esc">
          <button
            type="button"
            aria-label="Discard"
            disabled={!o}
            onClick={() => {
              editing.drop();
              s.focus();
            }}
            className={small}
          >
            <X {...icon} />
          </button>
        </Tooltip>
        <Tooltip label="Done" keys="Enter">
          <button
            type="button"
            aria-label="Done"
            disabled={!o}
            onClick={() => {
              editing.finish();
              s.focus();
            }}
            className={small}
          >
            <Check {...icon} />
          </button>
        </Tooltip>
      </div>
      <div className="relative min-w-0 flex-1 border-border border-l">
        <div className="max-h-28 overflow-y-auto">
          <Field
            s={s}
            where="bar"
            field={field}
            shown={on.input(at.r, at.c)}
            label={`Contents of ${cellName(at)}`}
            className={cn("min-h-8 px-2.5 py-1.5 text-sm leading-5 max-sm:text-lg")}
          />
        </div>
        {o?.where === "bar" && <Suggestions s={s} />}
      </div>
      {why && (
        <p className="max-w-[45%] shrink-0 px-3 py-1.5 text-danger-text text-xs leading-5">
          <span className="font-medium">{isError(v) && v.error}</span> {why}
        </p>
      )}
    </div>
  );
}

function NameBox({ s, name }: { s: Session; name: string }) {
  const go = (el: HTMLInputElement) => {
    const ref = readRef(el.value);
    const id = ref?.sheet === undefined ? s.sheet.id : s.book.idOf(ref.sheet);
    if (!ref || !id) {
      el.value = name;
      return;
    }
    s.open(id);
    const b = refRect(ref);
    s.select([s.whole(b)], { r: b.r0, c: b.c0 });
    s.reveal({ r: b.r0, c: b.c0 });
  };
  return (
    <input
      aria-label="Cell or area"
      defaultValue={name}
      onFocus={(e) => {
        s.editing.finish();
        e.currentTarget.select();
      }}
      onBlur={(e) => {
        e.currentTarget.value = name;
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== "Escape") return;
        // or the same press would go on into the grid
        e.preventDefault();
        if (e.key === "Enter") go(e.currentTarget);
        s.focus();
      }}
      className="h-8 w-24 shrink-0 bg-transparent px-3 text-sm tabular-nums outline-none hover:bg-surface-hover focus:bg-surface-hover max-sm:w-18 max-sm:px-2 max-sm:text-lg"
    />
  );
}
