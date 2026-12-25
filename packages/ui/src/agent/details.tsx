"use client";

import { CalendarDays, Clock, X } from "lucide-react";
import { motion } from "motion/react";
import { type FormEvent, type ReactNode, useEffect, useRef } from "react";
import { Button } from "../button";
import { cn } from "../cn";
import { enter } from "./conversation";

export type Detail = {
  id: string;
  label: string;
  input?: "date" | "time" | "tel" | "email" | "long";
  half?: true;
  hint: string;
};

const box =
  "w-full rounded-[8px] border border-border-strong bg-bg px-2.5 text-fg text-sm outline-none transition-colors placeholder:text-fg-subtle hover:border-border-control focus:border-ring focus:ring-3 focus:ring-ring/20 pointer-coarse:text-base";

// a day or an hour as people write it, in their own way of writing it
const sayDay = (iso: string) => {
  const day = new Date(`${iso}T00:00`);
  const far = day.getTime() - Date.now() > 300 * 864e5 || day.getTime() < Date.now() - 864e5;
  return day.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(far && { year: "numeric" }),
  });
};
const sayTime = (hm: string) => {
  const at = new Date(`2000-01-01T${hm}`);
  const said = at.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return said
    .replace(/:00(?=\s?[AP]M)/i, "")
    .replace(/\s?([AP]M)/i, (_, m) => ` ${m.toLowerCase()}`);
};

// anything can be typed, "every Tuesday" too; the button opens the picker of the device
function Pick({
  kind,
  value,
  onPick,
}: {
  kind: "date" | "time";
  value: string;
  onPick: (text: string) => void;
}) {
  const native = useRef<HTMLInputElement>(null);
  // an hour that is there already becomes the first of two
  const open = kind === "time" && !!value && !/\bto\b/.test(value);
  const Icon = kind === "date" ? CalendarDays : Clock;
  return (
    <span className="absolute inset-y-0 right-0 w-8">
      <input
        ref={native}
        type={kind}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0"
        onChange={(e) => {
          if (!e.target.value) return;
          const said = kind === "date" ? sayDay(e.target.value) : sayTime(e.target.value);
          onPick(open ? `${value} to ${said}` : said);
        }}
      />
      <button
        type="button"
        aria-label={kind === "date" ? "Pick a day" : open ? "Pick when it ends" : "Pick a time"}
        onClick={() => {
          const el = native.current!;
          el.value = "";
          try {
            el.showPicker();
          } catch {
            el.focus();
          }
        }}
        className="absolute inset-0 grid place-items-center rounded-[8px] text-fg-subtle transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
      >
        <Icon size={14} strokeWidth={1.5} />
      </button>
    </span>
  );
}

function Line({
  field: { id, label, input, half, hint },
  value,
  onChange,
}: {
  field: Detail;
  value: string;
  onChange: (v: string) => void;
}) {
  const picks = input === "date" || input === "time";
  const shared = { name: id, value, placeholder: hint, autoComplete: "off" } as const;
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the box is inside, one of two kinds
    <label className={cn("flex min-w-0 flex-col gap-1", half ? "col-span-1" : "col-span-2")}>
      <span className="truncate text-fg-muted text-xs">{label}</span>
      {input === "long" ? (
        <textarea
          {...shared}
          rows={3}
          onChange={(e) => onChange(e.target.value)}
          className={cn(box, "resize-none py-1.5 leading-snug")}
        />
      ) : (
        <span className="relative block">
          <input
            {...shared}
            type={input === "tel" || input === "email" ? input : "text"}
            enterKeyHint="next"
            onChange={(e) => onChange(e.target.value)}
            className={cn(box, "h-8 pointer-coarse:h-10", picks && "pr-8")}
          />
          {picks && <Pick kind={input} value={value} onPick={onChange} />}
        </span>
      )}
    </label>
  );
}

const linesOf = (form: HTMLFormElement | null) => [
  ...(form?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[name]") ?? []),
];

// all that is asked before a piece is drawn, at once and on one card, where the message box was
export function DetailsCard({
  title,
  fields,
  values,
  onChange,
  onDraw,
  onSamples,
  onClose,
  children,
}: {
  title: string;
  fields: Detail[];
  values: Record<string, string>;
  onChange: (id: string, value: string) => void;
  onDraw: () => void;
  onSamples: () => void;
  // back to the message box
  onClose: () => void;
  // the looks and the photo
  children?: ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  // the first thing to fill in is ready to be typed, unless the user is busy elsewhere. a phone
  // would cover half the card with its keyboard
  useEffect(() => {
    if (document.activeElement !== document.body || matchMedia("(pointer: coarse)").matches) return;
    const lines = linesOf(form.current);
    (lines.find((x) => !x.value) ?? lines[0])?.focus({ preventScroll: true });
  }, []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onDraw();
  };
  return (
    <motion.form
      {...enter}
      ref={form}
      aria-label={title}
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          return onClose();
        }
        if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
        if (e.metaKey || e.ctrlKey) return submit(e);
        // return goes on to the next line, and draws from the last
        const lines = linesOf(form.current);
        const at = lines.indexOf(e.target as HTMLInputElement);
        const next = lines[at + 1];
        if (at < 0 || !next || e.target instanceof HTMLTextAreaElement) return;
        e.preventDefault();
        next.focus();
      }}
      className="mx-3 mt-2 mb-3 flex min-h-0 flex-col overflow-hidden rounded-[12px] border border-border-strong bg-surface-raised shadow-md"
    >
      <header className="flex h-10 shrink-0 items-center gap-2 pr-1.5 pl-3">
        <h3 className="min-w-0 flex-1 truncate font-medium text-sm">{title}</h3>
        <button
          type="button"
          aria-label="Back to the request"
          onClick={onClose}
          className="grid size-7 place-items-center rounded-[6px] text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </header>
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-3 pt-0.5 pb-3 [scrollbar-width:thin]">
        <div className="grid grid-cols-2 gap-x-2 gap-y-2.5">
          {fields.map((f) => (
            <Line
              key={f.id}
              field={f}
              value={values[f.id] ?? ""}
              onChange={(v) => onChange(f.id, v)}
            />
          ))}
        </div>
        {children}
      </div>
      <footer className="flex h-12 shrink-0 items-center gap-1.5 border-border border-t px-2.5">
        <Button variant="ghost" onClick={onSamples} type="button">
          Use samples
        </Button>
        <Button variant="primary" type="submit" className="ml-auto">
          Draw it
        </Button>
      </footer>
    </motion.form>
  );
}
