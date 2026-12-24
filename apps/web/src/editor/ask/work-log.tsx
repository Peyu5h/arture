"use client";

import { PAIRINGS, PALETTES } from "@arture/templates";
import { type StepItem, Steps } from "@arture/ui/agent";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import {
  BookOpen,
  Brain,
  Check,
  Eye,
  FileSearch,
  ImageIcon,
  type LucideIcon,
  Palette,
  PenLine,
  Plug,
  Search,
  Shapes,
  Type,
} from "lucide-react";
import { z } from "zod";
import { touched } from "./focus";

export type Part = UIMessage["parts"][number];
export const WRITES = new Set(["apply_ops", "apply_palette", "apply_fonts", "add_element"]);

const Out = z
  .object({
    ok: z.boolean().optional(),
    declined: z.boolean().optional(),
    applied: z.number().optional(),
    items: z.array(z.unknown()).optional(),
    photos: z.array(z.unknown()).optional(),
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
    // a batch with one bad op still landed the rest
    p.state === "output-error" || (o?.ok === false && !o.applied)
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
    case "look":
      return { icon: Eye, title: run ? "Looking at the page" : "Looked at the page", state };
    case "find_photos":
      return {
        icon: ImageIcon,
        title: run ? "Looking for photos" : "Looked for photos",
        detail: [i.query, o?.photos && `${o.photos.length} found`].filter(Boolean).join(" · "),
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

const STATUS = { ok: "done", fail: "failed", skip: "skipped", run: "active" } as const;
const undoBtn =
  "rounded-sm px-1 text-fg-muted hover:bg-surface-active hover:text-fg focus-visible:outline-2 focus-visible:outline-ring";

// one run of tool calls as a kit timeline; writes get an undo, every row opens its raw call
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
  const edits = parts.filter((p) => isToolUIPart(p) && WRITES.has(getToolName(p))).length;
  const items: StepItem[] = parts.map((p, i) => {
    const row = describe(p);
    const tool = isToolUIPart(p) ? p : null;
    const write = tool && WRITES.has(getToolName(tool)) && row.state === "ok";
    const gone = !!tool && undone.has(tool.toolCallId);
    return {
      id: tool?.toolCallId ?? `r${i}`,
      icon: row.icon,
      label: row.title,
      detail: [row.detail, gone && "Undone"].filter(Boolean).join(" · ") || undefined,
      status: STATUS[row.state],
      details:
        p.type === "reasoning"
          ? p.text
          : tool
            ? JSON.stringify(
                {
                  input: tool.input,
                  ...(tool.state === "output-available" && { output: tool.output }),
                },
                // pictures are for the agent's eyes, not for reading
                (k, v) => (k === "image" ? undefined : v),
                1,
              )
            : undefined,
      action:
        write && !gone ? (
          <button type="button" onClick={() => onUndo(tool.toolCallId)} className={undoBtn}>
            Undo
          </button>
        ) : undefined,
      onHover: tool && onHover ? (on) => onHover(on ? touched(tool) : null) : undefined,
    };
  });
  return (
    <Steps
      items={items}
      active={active}
      summary={`${parts.length} step${parts.length === 1 ? "" : "s"}${edits ? `, ${edits} edit${edits === 1 ? "" : "s"}` : ""}`}
    />
  );
}
