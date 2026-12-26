import { PhotoEdit } from "@arture/schema";
import type { RunPhase } from "@arture/ui/agent";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { z } from "zod";
import { touched } from "./focus";

type Part = UIMessage["parts"][number];
type Tool = Extract<Part, { toolCallId: string }>;
export const WRITES: ReadonlySet<string> = new Set([
  "apply_ops",
  "apply_palette",
  "apply_fonts",
  "add_element",
  "edit_photo",
]);
// getting its bearings, not something to show as progress
const QUIET = new Set(["read_doc", "load_skill", "show_plan", "ask_user"]);

// inputs arrive a few characters at a time, so every field may be missing or cut short
const In = z.looseObject({
  title: z.string().optional().catch(undefined),
  steps: z.array(z.string()).optional().catch(undefined),
  step: z.number().optional().catch(undefined),
  label: z.string().optional().catch(undefined),
  query: z.string().optional().catch(undefined),
  ops: z.array(z.unknown()).optional().catch(undefined),
});
const Out = z.looseObject({
  ok: z.boolean().optional(),
  declined: z.boolean().optional(),
  applied: z.number().optional(),
  ids: z.record(z.string(), z.string()).optional(),
  image: z.string().optional(),
  photos: z.array(z.looseObject({ id: z.string() })).optional(),
  thumbs: z.array(z.string()).optional(),
});
const read = <T extends z.ZodType>(schema: T, v: unknown) => {
  const r = schema.safeParse(v ?? {});
  return r.success ? r.data : (schema.parse({}) as z.infer<T>);
};
const over = (p: Tool) => p.state === "output-available" || p.state === "output-error";
const failed = (p: Tool) => {
  const o = read(Out, p.state === "output-available" ? p.output : null);
  return p.state === "output-error" || (o.ok === false && !o.applied);
};

// a photo edit while it is made and once it is there
function photoEdit(input: unknown): [string, string] {
  const { edit, what } = PhotoEdit.safeParse(input).data ?? {};
  if (edit === "cutout") return ["Removing the background", "Removed the background"];
  if (edit === "erase" && what) return [`Erasing ${what}`, `Erased ${what}`];
  if (edit === "expand") return ["Painting in new edges", "Expanded the photo"];
  if (edit === "enhance") return ["Enhancing the photo", "Enhanced the photo"];
  return ["Editing the photo", "Edited the photo"];
}

const isCreate = (o: unknown) => (o as { op?: string } | null)?.op === "create";

// what a tool is doing, in the words a person would use
export function doing(name: string, input: unknown) {
  const { query, ops } = read(In, input);
  // the last one is still being written
  const n = (ops ?? []).slice(0, -1).filter(isCreate).length;
  const changes = !!ops?.length && !ops.some(isCreate);
  switch (name) {
    case "read_doc":
      return "Reading the page";
    case "design_kit":
      return "Choosing colours and type";
    case "find_photos":
      return query ? `Looking for photos of ${query}` : "Looking for photos";
    case "find_elements":
      return "Looking for shapes";
    case "add_element":
      return "Adding a shape";
    case "apply_palette":
      return "Recolouring";
    case "apply_fonts":
      return "Setting the type";
    case "look":
      return "Checking how it looks";
    case "edit_photo":
      return photoEdit(input)[0];
    case "apply_ops":
      return changes
        ? "Adjusting"
        : n
          ? `Drawing, ${n} layer${n === 1 ? "" : "s"} so far`
          : "Drawing";
    default:
      return "Thinking";
  }
}
const did = (name: string, input: unknown) =>
  ({
    design_kit: "Chose colours and type",
    find_photos: "Looked through photos",
    find_elements: "Looked through shapes",
    add_element: "Added a shape",
    apply_palette: "Recoloured the page",
    apply_fonts: "Set the type",
    look: "Checked how it looks",
    edit_photo: photoEdit(input)[1],
  })[name] ??
  read(In, input).label ??
  name.replace(/_/g, " ");

// how a kind of work is told: which tools change something, and what each does and did
export type Words = {
  writes: ReadonlySet<string>;
  quiet: ReadonlySet<string>;
  doing: (name: string, input: unknown) => string;
  did: (name: string, input: unknown) => string;
  // what new things are called, a layer when left out
  thing?: string;
};
const DESIGN: Words = { writes: WRITES, quiet: QUIET, doing, did };

// the plan step each tool belongs to: the agent says so, else a fair guess from the kind of work
function stepsOf(work: Tool[], n: number) {
  let writes = 0;
  let checked = false;
  return work.map((p) => {
    const name = getToolName(p);
    if (WRITES.has(name)) writes++;
    else if (name === "look" && writes) checked = true;
    const said = read(In, p.input).step;
    if (said) return Math.min(n, Math.max(1, said));
    if (checked) return n;
    return writes ? Math.min(Math.max(2, n - 1), writes + 1) : 1;
  });
}

// the tools that put a photo they were shown to use
const PLACES = new Set(["apply_ops", "edit_timeline"]);
function photosOf(tools: Tool[]) {
  const placed = JSON.stringify(
    tools.filter((p) => PLACES.has(getToolName(p))).map((p) => p.input),
  );
  return (p: Tool) => {
    const { photos = [], thumbs = [] } = read(Out, "output" in p ? p.output : null);
    return thumbs.map((src, i) => ({
      src,
      picked: !!photos[i] && placed.includes(`:${photos[i].id}"`),
    }));
  };
}

export type Phase = Pick<RunPhase, "label" | "state" | "doing"> & {
  ids: string[];
  photos: { src: string; picked: boolean }[];
};
export type Run = {
  // a single quick change needs one line, not a card
  small: boolean;
  title: string;
  phases: Phase[];
  made: number;
  changed: boolean;
  declined: boolean;
  failed: boolean;
  picture: string | undefined;
};

// everything the agent did for one request, as one story; null when it only talked
export function readRun(
  parts: readonly Part[],
  running: boolean,
  waiting = false,
  words: Words = DESIGN,
): Run | null {
  const tools = parts.filter(isToolUIPart);
  const work = tools.filter((p) => !words.quiet.has(getToolName(p)));
  const planned = tools.findLast((p) => getToolName(p) === "show_plan");
  const plan = read(In, planned?.input);
  const names = plan.steps?.filter(Boolean) ?? [];
  if (!work.length && !names.length) return null;
  const writes = work.filter((p) => words.writes.has(getToolName(p)));
  const last = parts.at(-1);
  const live = tools.at(-1);
  const now = live && !over(live) ? words.doing(getToolName(live), live.input) : "Thinking";
  const spoke = last?.type === "text";
  // the piece that put the most on the page says what it was; later ones are touch-ups
  const size = (p: Tool) => read(In, p.input).ops?.filter(isCreate).length ?? 0;
  const write = writes.toSorted((a, b) => size(b) - size(a))[0];
  const pics = photosOf(tools);
  const make = (label: string, state: Phase["state"], own: Tool[]): Phase => ({
    label,
    state: waiting && state === "active" ? "paused" : state,
    ...(state === "active" && !waiting && { doing: now }),
    ids: own.flatMap(touched),
    photos: own.flatMap(pics).slice(0, 9),
  });

  let phases: Phase[];
  if (names.length) {
    const at = stepsOf(work, names.length);
    const here = Math.max(1, ...at);
    phases = names.map((label, i) => {
      const own = work.filter((_, j) => at[j] === i + 1);
      const state = !running && spoke ? "done" : i + 1 < here ? "done" : "next";
      return make(label, running && i + 1 === here ? "active" : state, own);
    });
  } else {
    phases = work.map((p, i) => {
      const busy = running && i === work.length - 1;
      return make(words.did(getToolName(p), p.input), busy ? "active" : "done", [p]);
    });
  }
  const outs = tools.map((p) => read(Out, p.state === "output-available" ? p.output : null));
  return {
    small:
      !names.length && work.every((p) => words.writes.has(getToolName(p))) && writes.length < 3,
    title: plan.title ?? (write ? words.did(getToolName(write), write.input) : "Working on it"),
    phases,
    made: new Set(outs.flatMap((o) => Object.values(o.ids ?? {}))).size,
    changed: writes.some((p) => over(p) && !failed(p)),
    declined: outs.some((o) => o.declined),
    failed: writes.length > 0 && writes.every((p) => over(p) && failed(p)),
    picture: outs.findLast((o) => o.image && !o.photos)?.image,
  };
}
