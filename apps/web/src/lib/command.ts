import { DoAction } from "@arture/ai-client/action";
import type { LucideIcon } from "lucide-react";

// something that can be done in an editor: its keys, menus and search all read it from here
export type Command<C, G extends string = string> = {
  id: string;
  label: string;
  group: G;
  keys?: string;
  icon?: LucideIcon;
  danger?: boolean;
  // what it is called while one of two things can happen
  name?: (c: C) => string;
  when?: (c: C) => boolean;
  // somebody has to go on from there: a window opens, or the pointer waits
  asks?: boolean;
  run: (c: C) => unknown;
};
export const ready = <C>(c: C, { when }: { when?: (c: C) => boolean }) => when?.(c) ?? true;

// what a model can do by itself, as things stand
export const offered = <C>(c: C, all: readonly Command<C>[]) =>
  all
    .filter((cmd) => !cmd.asks)
    .map((cmd) => `${cmd.id}: ${cmd.name?.(c) ?? cmd.label}${ready(c, cmd) ? "" : " (not now)"}`);

// does one of them for a model. the answer is the list without an id, or what is in the way
export async function runNamed<C>(
  c: C,
  all: readonly Command<C>[],
  input: unknown,
  // chooses what it is done to, or says why it cannot
  choose: (on: string) => string | undefined,
) {
  const fail = (error: string) => ({ ok: false as const, error });
  const q = DoAction.safeParse(input);
  if (!q.success) return fail(q.error.message);
  const { id, on } = q.data;
  const lost = on && choose(on);
  if (lost) return fail(lost);
  if (!id) return { ok: true as const, text: offered(c, all).join("\n") };
  const cmd = all.find((x) => x.id === id);
  if (!cmd) return fail(`there is no action "${id}"; call it without an id for the list`);
  const name = cmd.name?.(c) ?? cmd.label;
  const keys = cmd.keys ? ` with ${cmd.keys}` : "";
  if (cmd.asks) return fail(`only the person can do "${name}"${keys}; tell them so`);
  if (!ready(c, cmd)) return fail(`"${name}" cannot be done now: nothing it works on is chosen`);
  await cmd.run(c);
  return { ok: true as const, text: `done: ${name}` };
}
