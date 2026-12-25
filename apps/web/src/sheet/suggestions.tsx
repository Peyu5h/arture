import { cn } from "@arture/ui";
import type { Session } from "./session";
import { useAll } from "./use-session";

// functions that fit what is typed, or what the one around the caret wants next
export function Suggestions({ s }: { s: Session }) {
  useAll(s);
  const { help, pick } = s.editing;
  if (!help) return null;
  const box =
    "absolute top-full left-0 z-(--z-float) mt-1 w-80 max-w-[calc(100vw-1rem)] rounded-md bg-surface-raised p-1 text-sm shadow-md";
  if ("list" in help)
    return (
      <div role="listbox" id="sheet-functions" aria-label="Functions" className={box}>
        {help.list.map((f, i) => (
          <div
            key={f.name}
            role="option"
            tabIndex={-1}
            aria-selected={i === pick}
            onPointerDown={(e) => {
              e.preventDefault();
              s.editing.accept(f);
            }}
            className={cn(
              "cursor-default rounded-sm px-2 py-1 hover:bg-surface-hover",
              i === pick && "bg-surface-active",
            )}
          >
            <span className="font-medium font-mono text-xs">{f.name}</span>
            {i === pick && <span className="block text-fg-muted text-xs">{f.help}</span>}
          </div>
        ))}
      </div>
    );
  const { fn, arg } = help;
  // the last ones may be repeated
  const at = Math.min(arg, fn.args.length - 1);
  return (
    <div className={cn(box, "px-3 py-2")}>
      <p className="font-mono text-fg-muted text-xs">
        {fn.name}(
        {fn.args.map((a, i) => (
          <span key={`${a}${i.toString()}`}>
            {i > 0 && ", "}
            <span className={cn(i === at && "font-medium text-fg")}>{a}</span>
          </span>
        ))}
        )
      </p>
      <p className="mt-1 text-fg-muted text-xs">{fn.help}</p>
    </div>
  );
}
