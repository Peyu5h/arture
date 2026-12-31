import {
  addRule,
  changeRule,
  dropRule,
  moveRule,
  PALE,
  type RuleSpec,
  rectName,
  sayRule,
} from "@arture/sheet";
import { Button, cn } from "@arture/ui";
import { ChevronDown, ChevronUp, type LucideIcon, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Session } from "../session";
import { useSteps } from "../use-session";
import { Cells, FULL, Of } from "./parts";
import { Edit, Sample, SCALES } from "./rule";

const NEW: [string, RuleSpec][] = [
  ["Cells that match", { kind: "when", when: "more", style: { fill: PALE[2]! } }],
  ["Colour scale", { kind: "scale", colors: SCALES[3]! }],
  ["Bars", { kind: "bars", color: FULL[4]! }],
];

// colours that follow what is in the cells
export function HighlightPanel({ s }: { s: Session }) {
  useSteps(s);
  const [open, setOpen] = useState<string | null>(null);
  const { sheet, area } = s;
  // a match begins with what the active cell holds
  const begun = (rule: RuleSpec): RuleSpec => {
    const { r, c } = s.sel.at;
    if (rule.kind !== "when") return rule;
    const words = typeof sheet.value(r, c) !== "number";
    return { ...rule, when: words ? "is" : "more", to: sheet.text(r, c) };
  };
  return (
    <div className="space-y-5 p-3">
      <section aria-label="New colours">
        <Of at={rectName(area)} />
        <div className="grid gap-1.5">
          {NEW.map(([label, rule]) => (
            <Button key={label} onClick={() => setOpen(addRule(s.book, sheet, area, begun(rule)))}>
              {label}
            </Button>
          ))}
        </div>
      </section>
      {sheet.rules.length > 0 ? (
        <section aria-label="On this sheet">
          <h3 className="pb-1 text-fg-subtle text-xs">On this sheet, the first one wins</h3>
          <ul className="-mx-1.5 space-y-px">
            {sheet.rules.map((r, i) => (
              <li key={r.id} className={cn("rounded-sm", open === r.id && "bg-surface-hover")}>
                <button
                  type="button"
                  aria-expanded={open === r.id}
                  onClick={() => {
                    setOpen(open === r.id ? null : r.id);
                    s.reveal({ r: r.r0, c: r.c0 });
                  }}
                  className="flex h-9 w-full items-center gap-2 rounded-sm px-1.5 text-left hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Sample rule={r.rule} />
                  <span className="truncate text-sm">{sayRule(r.rule)}</span>
                  <span className="ml-auto shrink-0 text-fg-subtle text-xs tabular-nums">
                    {rectName(r)}
                  </span>
                </button>
                {open === r.id && (
                  <div className="space-y-2.5 px-1.5 pt-1 pb-2">
                    <Edit
                      rule={r.rule}
                      onChange={(rule) => changeRule(s.book, sheet, r.id, { rule })}
                    />
                    <div className="flex items-center gap-1">
                      <Cells at={r} onDone={(at) => changeRule(s.book, sheet, r.id, { at })} />
                      <Act
                        label="Move up"
                        Icon={ChevronUp}
                        off={i === 0}
                        run={() => moveRule(s.book, sheet, r.id, -1)}
                      />
                      <Act
                        label="Move down"
                        Icon={ChevronDown}
                        off={i === sheet.rules.length - 1}
                        run={() => moveRule(s.book, sheet, r.id, 1)}
                      />
                      <Act label="Delete" Icon={Trash2} run={() => dropRule(s.book, sheet, r.id)} />
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-fg-subtle text-xs leading-relaxed">
          The cells you chose take a colour by what is in them, and change it when they do.
        </p>
      )}
    </div>
  );
}

const Act = ({
  label,
  Icon,
  off,
  run,
}: {
  label: string;
  Icon: LucideIcon;
  off?: boolean;
  run: () => void;
}) => (
  <button
    type="button"
    aria-label={label}
    disabled={off}
    onClick={run}
    className="grid size-7 shrink-0 place-items-center rounded-sm text-fg-muted hover:bg-surface-active hover:text-fg focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40"
  >
    <Icon size={14} strokeWidth={1.5} aria-hidden />
  </button>
);
