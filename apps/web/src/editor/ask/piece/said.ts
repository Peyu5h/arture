import {
  factLines,
  factsPrompt,
  PieceBrief,
  type Sample,
  startPrompt,
} from "@arture/ai-client/piece";
import type { Engine } from "@arture/engine";
import type { UIMessage } from "ai";
import { pictureOf } from "./photo";
import { type Start, Started } from "./start";

const FACTS = "data-facts";
type Parts = UIMessage["parts"];

const START = "data-start";

// a request as it is sent: the words, what was filled in on the card, their picture, the design
// it begins from, and last the same and their brand in words for the model, which nobody is shown
export function said(text: string, piece?: PieceBrief, start?: Start, brand?: string): Parts {
  const url = pictureOf(piece?.photo?.id);
  const facts = start
    ? startPrompt(start.title, piece, start.samples)
    : piece?.facts && factsPrompt(piece);
  const told = [facts, brand].filter(Boolean).join("\n\n");
  return [
    { type: "text", text },
    ...(piece?.facts || url ? [{ type: FACTS, data: piece } as const] : []),
    ...(start ? [{ type: START, data: Started.parse(start) } as const] : []),
    ...(url ? [{ type: "file", mediaType: "image/jpeg", url } as const] : []),
    ...(told ? [{ type: "text", text: told } as const] : []),
  ];
}

// what somebody typed themselves
export const typed = (parts: Parts) => parts.find((p) => p.type === "text")?.text ?? "";
export const startOf = (parts: Parts) =>
  parts.flatMap((p) => (p.type === START ? (Started.safeParse(p.data).data ?? []) : []))[0];

export const factsOf = (parts: Parts): PieceBrief | undefined =>
  parts.flatMap((p) => (p.type === FACTS ? (PieceBrief.safeParse(p.data).data ?? []) : []))[0];

// all that somebody told us or put on the page themselves. in another language the days and
// months have other names, so nothing is held against a translation
export function knownBy(
  engine: Engine,
  messages: readonly Pick<UIMessage, "parts">[],
  samples: readonly Sample[] = [],
) {
  const words = messages.flatMap(({ parts }) => [
    typed(parts),
    ...factLines(factsOf(parts) ?? { kind: "invite" }),
  ]);
  if (/translat/i.test(words.join(" "))) return undefined;
  for (const n of engine.store.all())
    if (n.type === "text" && !samples.some((s) => s.id === n.id))
      words.push(n.runs.map((r) => r.text).join(""));
  return words.join("\n");
}
