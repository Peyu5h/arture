"use client";

import { PAIRINGS, PALETTES } from "@arture/templates";
import { cn } from "@arture/ui";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import {
  BookOpen,
  Brain,
  Check,
  ChevronRight,
  FileSearch,
  type LucideIcon,
  Palette,
  PenLine,
  Plug,
  Search,
  Shapes,
  TriangleAlert,
  Type,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { z } from "zod";
import { touched } from "./focus";

export type Part = UIMessage["parts"][number];
export const WRITES = new Set(["apply_ops", "apply_palette", "apply_fonts", "add_element"]);
const icon = { size: 13, strokeWidth: 1.5, absoluteStrokeWidth: true };

const Out = z
  .object({
    ok: z.boolean().optional(),
    declined: z.boolean().optional(),
    applied: z.number().optional(),
    items: z.array(z.unknown()).optional(),
  })
  .passthrough();
const In = z
  .object({
    id: z.string().optional(),
    label: z.string().optional(),
    query: z.string().optional(),
    name: z.string().optional(),
    ops: z.array(z.unknown()).optional(),
  })
  .passthrough();

type Row = {
  icon: LucideIcon;
  title: string;
  detail?: string;
  state: "run" | "ok" | "fail" | "skip";
};

function describe(p: Part): Row {
  if (p.type === "reasoning")
    return {
      icon: Brain,
      title: p.state === "streaming" ? "Thinking" : "Thought it through",
      state: p.state === "streaming" ? "run" : "ok",
    };
  if (!isToolUIPart(p)) return { icon: Check, title: "", state: "ok" };
  const name = getToolName(p);
  const input = In.safeParse(p.input ?? {});
  const i = input.success ? input.data : {};
  const out = p.state === "output-available" ? Out.safeParse(p.output) : null;
  const o = out?.success ? out.data : null;
  const state: Row["state"] =
    p.state === "output-error" || o?.ok === false
      ? o?.declined
        ? "skip"
        : "fail"
      : p.state === "output-available"
        ? "ok"
        : "run";
  const run = state === "run";
  const named = (list: readonly { id: string; name: string }[]) =>
    list.find((x) => x.id === i.id)?.name ?? i.id;
  switch (name) {
    case "read_doc":
      return {
        icon: FileSearch,
        title: run ? "Reading the page" : "Read the page",
        detail: o?.items ? `${o.items.length} layers` : undefined,
        state,
      };
    case "load_skill":
      return {
        icon: BookOpen,
        title: run ? "Loading a skill" : "Loaded skill",
        detail: i.id,
        state,
      };
    case "design_kit":
      return {
        icon: Palette,
        title: run ? "Picking colours and type" : "Picked colours and type",
        detail: i.query,
        state,
      };
    case "find_elements":
      return {
        icon: Search,
        title: run ? "Searching shapes" : "Searched shapes",
        detail: i.query,
        state,
      };
    case "add_element":
      return {
        icon: Shapes,
        title: run ? "Adding a shape" : "Added a shape",
        detail: i.name,
        state,
      };
    case "apply_palette":
      return {
        icon: Palette,
        title: run ? "Recolouring" : "Recoloured the page",
        detail: named(PALETTES),
        state,
      };
    case "apply_fonts":
      return {
        icon: Type,
        title: run ? "Setting fonts" : "Set fonts",
        detail: named(PAIRINGS),
        state,
      };
    case "apply_ops": {
      const drawing = p.state === "input-streaming" ? Math.max(0, (i.ops?.length ?? 1) - 1) : 0;
      const title =
        state === "skip"
          ? "Skipped"
          : state === "fail"
            ? "Could not apply"
            : run
              ? drawing
                ? `Drawing ${drawing} layer${drawing === 1 ? "" : "s"}`
                : "Writing edits"
              : "Edited";
      return { icon: PenLine, title, detail: i.label ? `“${i.label}”` : undefined, state };
    }
    default:
      return {
        icon: Plug,
        title: `${run ? "Using" : "Used"} ${name.replace(/_/g, " ")}`,
        detail: p.type === "dynamic-tool" ? "MCP" : undefined,
        state,
      };
  }
}

const STATE_ICON = { ok: Check, fail: TriangleAlert, skip: X, run: null } as const;

export function WorkLog({
  parts,
  active,
  undone,
  onUndo,
  onHover,
}: {
  parts: Part[];
  active: boolean;
  undone: ReadonlySet<string>;
  onUndo: (id: string) => void;
  onHover?: (ids: string[] | null) => void;
}) {
  const [open, setOpen] = useState<boolean | null>(null);
  const shown = open ?? active;
  const rows = parts.map(describe);
  const now = rows.at(-1);
  const edits = parts.filter((p) => isToolUIPart(p) && WRITES.has(getToolName(p))).length;
  return (
    <div className="text-xs">
      <button
        type="button"
        aria-expanded={shown}
        onClick={() => setOpen(!shown)}
        className="-mx-1 flex w-[calc(100%+0.5rem)] items-center gap-1.5 rounded-sm px-1 py-1 text-left hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
      >
        <ChevronRight
          {...icon}
          className={cn(
            "shrink-0 text-fg-subtle transition-transform duration-(--duration-base)",
            shown && "rotate-90",
          )}
        />
        {active && now ? (
          <span className="shimmer-text min-w-0 flex-1 truncate font-medium">Working</span>
        ) : (
          <span className="min-w-0 flex-1 truncate text-fg-muted">
            {parts.length} step{parts.length === 1 ? "" : "s"}
            {edits ? `, ${edits} edit${edits === 1 ? "" : "s"}` : ""}
          </span>
        )}
      </button>
      <AnimatePresence initial={false}>
        {shown && (
          <motion.ol
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="mt-0.5 ml-[6px] overflow-hidden border-border border-l pl-2.5"
          >
            {parts.map((p, i) => (
              <Step
                key={"toolCallId" in p ? p.toolCallId : i}
                part={p}
                row={rows[i]!}
                undone={"toolCallId" in p && undone.has(p.toolCallId)}
                onUndo={onUndo}
                onHover={onHover}
              />
            ))}
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  );
}

function Step({
  part: p,
  row,
  undone,
  onUndo,
  onHover,
}: {
  part: Part;
  row: Row;
  undone: boolean;
  onUndo: (id: string) => void;
  onHover?: (ids: string[] | null) => void;
}) {
  const [more, setMore] = useState(false);
  const Icon = row.icon;
  const Mark = STATE_ICON[row.state];
  const tool = isToolUIPart(p) ? p : null;
  const write = tool && WRITES.has(getToolName(tool)) && row.state === "ok";
  const body =
    p.type === "reasoning"
      ? p.text
      : tool
        ? JSON.stringify(
            {
              input: tool.input,
              ...(tool.state === "output-available" && { output: tool.output }),
            },
            null,
            1,
          )
        : "";
  return (
    <li onMouseEnter={() => tool && onHover?.(touched(tool))} onMouseLeave={() => onHover?.(null)}>
      <div className="flex items-center gap-2 py-1">
        <Icon {...icon} className="shrink-0 text-fg-subtle" />
        <button
          type="button"
          aria-expanded={more}
          onClick={() => setMore(!more)}
          className="flex min-w-0 flex-1 items-baseline gap-1.5 text-left hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className={cn("shrink-0", row.state === "run" ? "shimmer-text" : "text-fg")}>
            {row.title}
          </span>
          {row.detail && <span className="truncate text-fg-subtle">{row.detail}</span>}
        </button>
        {write &&
          tool &&
          (undone ? (
            <span className="text-fg-subtle">Undone</span>
          ) : (
            <button
              type="button"
              onClick={() => onUndo(tool.toolCallId)}
              className="rounded-sm px-1 text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
            >
              Undo
            </button>
          ))}
        {Mark && (
          <Mark
            {...icon}
            className={cn("shrink-0", row.state === "fail" ? "text-danger" : "text-fg-subtle")}
          />
        )}
      </div>
      <AnimatePresence initial={false}>
        {more && body && (
          <motion.pre
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="mb-1.5 max-h-40 overflow-auto whitespace-pre-wrap rounded-sm border border-border px-2 py-1.5 font-mono text-[11px] text-fg-muted leading-relaxed"
          >
            {body}
          </motion.pre>
        )}
      </AnimatePresence>
    </li>
  );
}
