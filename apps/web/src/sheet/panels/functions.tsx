import { type Fn, FUNCTIONS } from "@arture/sheet";
import { useState } from "react";
import { SearchField } from "@/components/frame/search-field";
import type { Session } from "../session";

const GROUPS = [...new Set(FUNCTIONS.map((f) => f.group))];
const fits = (f: Fn, typed: string) =>
  `${f.name} ${f.help}`.toLowerCase().includes(typed.trim().toLowerCase());

// every function by what it is for; one that is pressed goes into the cell
export function FunctionsPanel({ s }: { s: Session }) {
  const [typed, setTyped] = useState("");
  const found = FUNCTIONS.filter((f) => fits(f, typed));
  const put = (f: Fn) => {
    const { editing } = s;
    if (!editing.open) editing.begin("cell", "=");
    editing.write(f);
  };
  return (
    <>
      <SearchField label="Search functions" value={typed} onChange={setTyped} />
      {!found.length && (
        <p className="px-3 py-2 text-fg-muted text-xs">
          Nothing for “{typed}”. Try what it should do, like average or date.
        </p>
      )}
      {GROUPS.map((group) => {
        const list = found.filter((f) => f.group === group);
        return list.length ? (
          <section key={group} aria-label={group} className="px-1.5 pb-3">
            <h3 className="px-1.5 py-1.5 text-fg-subtle text-xs">{group}</h3>
            {list.map((f) => (
              <button
                key={f.name}
                type="button"
                // the cell that is being typed into keeps its caret
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => put(f)}
                className="block w-full rounded-sm px-1.5 py-1.5 text-left transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="block font-medium text-xs">{f.name}</span>
                <span className="block text-fg-muted text-xs">{f.help}</span>
              </button>
            ))}
          </section>
        ) : null;
      })}
    </>
  );
}
