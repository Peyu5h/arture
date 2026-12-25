import { factLines, PieceBrief } from "@arture/ai-client/piece";
import type { Engine } from "@arture/engine";
import type { UIMessage } from "ai";
import { pictureOf } from "./photo";

const FACTS = "data-facts";
type Parts = UIMessage["parts"];

// a request as it is sent: the words, what was filled in on the card, and their picture
export function said(text: string, piece?: PieceBrief): Parts {
  const url = pictureOf(piece?.photo?.id);
  return [
    { type: "text", text },
    ...(piece?.facts || url ? [{ type: FACTS, data: piece } as const] : []),
    ...(url ? [{ type: "file", mediaType: "image/jpeg", url } as const] : []),
  ];
}

export const factsOf = (parts: Parts): PieceBrief | undefined =>
  parts.flatMap((p) => (p.type === FACTS ? (PieceBrief.safeParse(p.data).data ?? []) : []))[0];

// all that somebody told us or put on the page themselves. in another language the days and
// months have other names, so nothing is held against a translation
export function knownBy(engine: Engine, messages: readonly Pick<UIMessage, "parts">[]) {
  const words = messages.flatMap(({ parts }) => [
    ...parts.flatMap((p) => (p.type === "text" ? [p.text] : [])),
    ...factLines(factsOf(parts) ?? { kind: "invite" }),
  ]);
  if (/translat/i.test(words.join(" "))) return undefined;
  for (const n of engine.store.all())
    if (n.type === "text") words.push(n.runs.map((r) => r.text).join(""));
  return words.join("\n");
}
