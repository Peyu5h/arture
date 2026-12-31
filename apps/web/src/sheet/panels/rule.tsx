import { PALE, type RuleSpec, WHENS, type When } from "@arture/sheet";
import { cn, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@arture/ui";
import { Dots, FULL, Written } from "./parts";

export const SCALES = [
  ["#fbe3df", "#c8402a"],
  ["#dfeedd", "#3d7d38"],
  ["#dde7f8", "#3464b5"],
  ["#e5715c", "#fbe9cf", "#6ba964"],
  ["#6ba964", "#fbe9cf", "#e5715c"],
  ["#5f8ddb", "#ffffff", "#e5715c"],
];
const BARE: ReadonlySet<When> = new Set(["empty", "full", "same", "above", "below"]);

// the look of a rule at a glance
export function Sample({ rule }: { rule: RuleSpec }) {
  if (rule.kind === "scale") return <Steps colors={rule.colors} />;
  const { fill, color, bold } = rule.kind === "bars" ? { fill: rule.color } : rule.style;
  return (
    <span
      aria-hidden
      className={cn(
        "grid h-4 w-7 shrink-0 place-items-center rounded-xs border border-border-strong text-2xs text-neutral-900",
        bold && "font-semibold",
        rule.kind === "bars" && "mr-2 w-5 border-0",
      )}
      style={{ background: fill, color }}
    >
      {rule.kind === "when" && "12"}
    </span>
  );
}
const Steps = ({ colors }: { colors: readonly string[] }) => (
  <span
    aria-hidden
    className="flex h-4 w-7 shrink-0 overflow-hidden rounded-xs border border-border-strong"
  >
    {colors.map((c) => (
      <span key={c} className="flex-1" style={{ background: c }} />
    ))}
  </span>
);

export function Edit({ rule, onChange }: { rule: RuleSpec; onChange: (r: RuleSpec) => void }) {
  if (rule.kind === "bars")
    return (
      <Dots
        label="Colour"
        colors={FULL}
        value={rule.color}
        onPick={(color) => onChange({ ...rule, color })}
      />
    );
  if (rule.kind === "scale")
    return (
      <div className="flex gap-1.5">
        {SCALES.map((colors) => (
          <button
            key={colors.join()}
            type="button"
            aria-label={`Scale ${SCALES.indexOf(colors) + 1}`}
            aria-pressed={colors.join() === rule.colors.join()}
            onClick={() => onChange({ ...rule, colors })}
            className="rounded-xs focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 aria-pressed:outline-2 aria-pressed:outline-fg aria-pressed:outline-offset-1"
          >
            <Steps colors={colors} />
          </button>
        ))}
      </div>
    );
  const { when, to = "", and = "", style } = rule;
  const count = when === "top" || when === "bottom";
  const text = when === "has" || when === "hasnt" || when === "is" || when === "isnt";
  return (
    <>
      <Select
        value={when}
        onValueChange={(v) => {
          const next = v as When;
          const how = next === "top" || next === "bottom";
          onChange({ ...rule, when: next, ...(how !== count && { to: how ? "10" : "" }) });
        }}
      >
        <SelectTrigger aria-label="Condition">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(WHENS).map(([k, label]) => (
            <SelectItem key={k} value={k}>
              {`${label[0]!.toUpperCase()}${label.slice(1)}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {!BARE.has(when) && (
        <div className="flex items-center gap-2 text-xs">
          <Written
            label={count ? "How many" : "Compare with"}
            value={to}
            placeholder={count ? "10" : text ? "Words or a number" : "Number, date or today"}
            onDone={(v) => onChange({ ...rule, to: v })}
          />
          {when === "between" && (
            <>
              and
              <Written
                label="And"
                value={and}
                placeholder="Number, date or today"
                onDone={(v) => onChange({ ...rule, and: v })}
              />
            </>
          )}
        </div>
      )}
      <Dots
        label="Fill"
        colors={PALE}
        value={style.fill}
        onPick={(fill) =>
          onChange({ ...rule, style: { ...style, fill: style.fill === fill ? undefined : fill } })
        }
      />
      <div className="flex gap-3 text-xs">
        {(["bold", "strike"] as const).map((k) => (
          <label key={k} className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={!!style[k]}
              onChange={(e) =>
                onChange({ ...rule, style: { ...style, [k]: e.target.checked || undefined } })
              }
              className="accent-fg"
            />
            {k === "bold" ? "Bold" : "Struck through"}
          </label>
        ))}
      </div>
    </>
  );
}
