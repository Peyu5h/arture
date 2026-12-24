import { liveBatch } from "@arture/ai-client";
import type { Engine } from "@arture/engine";
import type { UIMessage } from "ai";
import { ensureFont } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { look, soon } from "../look";
import { fontsIn, host, perform } from "../tools";
import type { Turn } from "./format";

export type Part = UIMessage["parts"][number];
// what the file calls a layer, and the layer it became in this design
export type Names = Record<string, string>;
type Input = Turn["steps"][number]["input"];

const REFS = new Set(["id", "ids", "with", "parentId", "to", "before", "after", "page"]);
const named = (v: unknown) => typeof v === "string" && (v === "page" || v.startsWith("tmp_"));

const opsOf = (input: Input) =>
  (Array.isArray(input.ops) ? input.ops : []) as {
    op: string;
    id?: string;
    props?: { asset?: string };
  }[];
const madeIn = (input: Input) =>
  opsOf(input).flatMap((o) => (o.op === "create" && o.id ? [o.id] : []));

// swaps the names in a step for the layers they became; what the step makes itself keeps its name
export function bind(input: Input, names: Names): Input {
  const own = new Set(madeIn(input));
  const walk = (v: unknown, ref: boolean): unknown => {
    if (Array.isArray(v)) return v.map((x) => walk(x, ref));
    if (v && typeof v === "object")
      return Object.fromEntries(
        Object.entries(v).map(([k, x]) => [k, k === "props" ? x : walk(x, REFS.has(k))]),
      );
    return ref && named(v) && !own.has(v as string) ? (names[v as string] ?? v) : v;
  };
  return walk(input, false) as Input;
}

// true while every layer a turn changes is still there
export function fits(engine: Engine, turn: Turn, names: Names) {
  const made = new Set(turn.steps.flatMap((s) => madeIn(s.input)));
  const refs = JSON.stringify(turn.steps).match(/"(?:tmp_[\w-]+|page)"/g) ?? [];
  return refs
    .map((r) => r.slice(1, -1))
    .filter((r) => !made.has(r))
    .every((r) => engine.store.has(names[r] ?? ""));
}

const part = (tool: string, id: string, input: Input, output?: unknown) =>
  ({
    type: `tool-${tool}`,
    toolCallId: id,
    input,
    ...(output ? { state: "output-available", output } : { state: "input-streaming" }),
  }) as Part;
const text = (t: string) => ({ type: "text", text: t, state: "done" }) as const;

// a turn that was played before, as the conversation shows it
export function played(turn: Turn, names: Names, picture: string | undefined): Part[] {
  const parts = turn.steps.map(({ tool, input }, i) => {
    const ids = Object.fromEntries(madeIn(input).flatMap((n) => (names[n] ? [[n, names[n]]] : [])));
    return part(tool, `${i}`, bind(input, names), { ok: true, ids });
  });
  const seen = part("look", "look", {}, { ok: true, image: picture });
  return [...parts, ...(picture ? [seen] : []), text(turn.reply)];
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// a whole design in about nine seconds, a small change without a wait
const [WHOLE, SLOWEST] = [9000, 130];

// does the saved work of a turn on the open design with the agent's own tools, at a pace people
// can follow. nothing here depends on a model or on the network beyond our own files
export async function play(
  engine: Engine,
  pageId: string,
  turn: Turn,
  names: Names,
  stop: AbortSignal,
  show: (parts: Part[], layers: string[]) => void,
) {
  const all = turn.steps.flatMap((s) => opsOf(s.input));
  const pace = calm() ? 0 : Math.min(SLOWEST, WHOLE / all.length);
  const wait = (ms: number) =>
    new Promise<void>((done) => {
      if (stop.aborted || !ms) return done();
      setTimeout(done, ms);
      stop.addEventListener("abort", () => done(), { once: true });
    });
  const fonts = turn.steps.flatMap((s) => fontsIn(s.tool, s.input));
  const pictures = all.flatMap((o) => o.props?.asset ?? []);
  const parts: Part[] = [];
  const now: Names = { ...names, page: names.page ?? pageId };
  show([], []);
  await soon(Promise.all([...fonts.map(ensureFont), ...pictures.map(images.load)]), 6000);
  for (const [i, { tool, input: raw }] of turn.steps.entries()) {
    if (stop.aborted) break;
    const input = bind(raw, now);
    const id = `${i}`;
    if (tool !== "apply_ops") {
      const output = await perform(engine, now.page!, { name: tool, input });
      parts.push(part(tool, id, input, output));
      show(parts, []);
      await wait(pace && 700);
      continue;
    }
    const ops = opsOf(input);
    const live = liveBatch(
      engine,
      now.page!,
      host(new Set([...engine.store.all()].map((n) => n.id))),
    );
    let n = 0;
    while (n < ops.length && !stop.aborted) {
      const some = { ...input, ops: ops.slice(0, ++n) };
      live.push(some);
      show([...parts, part(tool, id, some)], Object.values(live.ids).slice(-1));
      await wait(pace);
    }
    const output = live.finish({ ...input, ops: ops.slice(0, n) });
    if ("ids" in output) Object.assign(now, output.ids);
    parts.push(part(tool, id, input, output));
    show(parts, []);
    await wait(pace && 400);
  }
  const mine = new Set(Object.values(now).filter((x) => engine.store.has(x)));
  const seen = await look(engine, now.page!, {}, { mine });
  parts.push(part("look", "look", {}, seen));
  if (!stop.aborted) parts.push(text(turn.reply));
  show(parts, []);
  return { parts, names: now, done: !stop.aborted };
}
