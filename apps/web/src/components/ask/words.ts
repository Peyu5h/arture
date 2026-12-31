import { z } from "zod";
import type { Words } from "@/editor/ask/run";

const Label = z.object({ label: z.string().min(3) });
const label = (input: unknown) => Label.safeParse(input).data?.label;

// what the tools of a kind of file are called while they run and once they are done. a batch that
// says what it does is called that
export function labelled({
  thing,
  writes,
  tools,
}: {
  thing: string;
  writes: readonly string[];
  tools: Record<string, readonly [doing: string, did: string]>;
}): Words {
  return {
    thing,
    writes: new Set(writes),
    quiet: new Set(["ask_user"]),
    doing: (name, input) => label(input) ?? tools[name]?.[0] ?? "Thinking",
    did: (name, input) => label(input) ?? tools[name]?.[1] ?? "Done",
  };
}
