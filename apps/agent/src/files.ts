import { doAction, template } from "@arture/ai-client/action";
import { PHOTO_SYSTEM, photoTools } from "@arture/ai-client/photo-tools";
import type { ToolSet } from "ai";
import { z } from "zod";

// kinds of files the agent works on besides designs and videos: each has a fixed prompt, tools that
// run in the browser, and a page of plain text that says what is in the open one
export type FileWork = { system: string; tools: ToolSet };
export const FILES = {
  photo: { system: PHOTO_SYSTEM, tools: photoTools },
} satisfies Record<string, FileWork>;

const LONGEST = 60_000;
export const FileBody = z.object({
  kind: z.string(),
  doc: z.string().transform((d) => d.slice(0, LONGEST)),
});

// the file goes after the fixed prompt, so the cached part stays the same
export function openFile(body: Record<string, unknown>) {
  const { kind = "", doc = "" } = FileBody.safeParse(body).data ?? {};
  const work = Object.hasOwn(FILES, kind) ? (FILES as Record<string, FileWork>)[kind] : undefined;
  if (!work) return;
  return {
    kind,
    with: { ...work.tools, do_action: doAction, template },
    system: `${work.system}\n\nThe open file:\n${doc}`,
  };
}
