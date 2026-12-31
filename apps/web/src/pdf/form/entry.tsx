import type { Value } from "@arture/pdf/write";
import { cn } from "@arture/ui";
import type { CSSProperties } from "react";
import type { PageNode, PdfSession } from "../session";
import type { Field } from "./fields";

// the page is white in every theme, and what is written on it is black
const look =
  "absolute m-0 rounded-none border-0 bg-[#2563eb14] p-0 px-0.5 text-black outline-none hover:bg-[#2563eb26] focus-visible:bg-[#2563eb1f] focus-visible:shadow-[0_0_0_1.5px_#2563eb]";

type Props<F extends Field = Field> = { s: PdfSession; page: PageNode; field: F };
type Of<K extends Field["kind"]> = Extract<Field, { kind: K }>;

export function Entry({ s, page, field }: Props) {
  if (field.kind === "sign") return <SignHere s={s} page={page} field={field} />;
  if (field.kind === "text") return <Text s={s} page={page} field={field} />;
  if (field.kind === "list") return <List s={s} page={page} field={field} />;
  return <Mark s={s} page={page} field={field} />;
}

const common = (field: Field) => {
  const { x: left, y: top, w: width, h: height } = field.box;
  const style: CSSProperties = {
    left,
    top,
    width,
    height,
    fontSize: field.size,
    fontFamily: "Arimo, Helvetica, Arial, sans-serif",
  };
  return {
    "data-field": field.name,
    "aria-label": field.label,
    "aria-required": field.must || undefined,
    title: field.label,
    style,
  };
};
const fill = ({ s, page, field }: Props, value: Value) =>
  s.fill(page.source!.file, field.name, value);

function Text(p: Props<Of<"text">>) {
  const { s, page, field } = p;
  const value = s.forms.valueOf(page.source!.file, field);
  const props = {
    ...common(field),
    defaultValue: value,
    maxLength: field.longest,
    onBlur: (e: { target: { value: string } }) =>
      e.target.value !== value && fill(p, e.target.value),
  };
  // the key starts it again when undo changes it
  if (field.lines)
    return <textarea key={value} {...props} className={cn(look, "resize-none leading-tight")} />;
  return (
    <input
      key={value}
      {...props}
      type={field.secret ? "password" : "text"}
      autoComplete="off"
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className={look}
    />
  );
}

function List(p: Props<Of<"list">>) {
  const { s, page, field } = p;
  const value = s.forms.valueOf(page.source!.file, field);
  return (
    <select
      {...common(field)}
      multiple={field.many}
      value={field.many ? [...value] : (value[0] ?? "")}
      onChange={(e) =>
        fill(
          p,
          [...e.target.selectedOptions].flatMap((o) => o.value || []),
        )
      }
      className={look}
    >
      {!field.many && <option value="">{"\u00a0"}</option>}
      {field.options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function Mark(p: Props<Of<"check" | "radio">>) {
  const { s, page, field } = p;
  const { file } = page.source!;
  const checked = s.forms.valueOf(file, field) === field.on;
  const { style, ...props } = common(field);
  const round = field.kind === "radio";
  return (
    <span data-field={field.name} className="absolute" style={style}>
      <input
        {...props}
        type={round ? "radio" : "checkbox"}
        name={round ? `${file}/${field.name}/${page.id}` : undefined}
        checked={checked}
        onChange={() => fill(p, checked && !round ? "" : field.on)}
        className={cn(look, "peer inset-0 size-full appearance-none", round && "rounded-full")}
      />
      <svg
        viewBox="0 0 16 16"
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden size-full text-black peer-checked:block"
      >
        {round ? (
          <circle cx={8} cy={8} r={4} fill="currentColor" />
        ) : (
          <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth={2} />
        )}
      </svg>
    </span>
  );
}

function SignHere({ s, page, field }: Props) {
  const props = common(field);
  const { x, y, w, h } = field.box;
  const signed = s.engine.store.childIds(page.id).some((id) => {
    const n = s.engine.store.get(id);
    if (!n) return false;
    const [cx, cy] = [n.x + n.w / 2, n.y + n.h / 2];
    return cx > x && cx < x + w && cy > y && cy < y + h;
  });
  if (signed) return null;
  return (
    <button
      {...props}
      type="button"
      onClick={() => s.set("signing", { page: page.id, box: field.box })}
      className={cn(look, "text-[#1d4ed8]")}
    >
      Sign here
    </button>
  );
}
