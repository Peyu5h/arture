import { z } from "zod";
import { FIELDS, PIECE, PIECES } from "./kinds";

const Fact = z.string().trim().max(600);
// what the browser knows about the piece somebody asked for
export const PieceBrief = z.object({
  kind: z.enum(PIECES),
  // filled in by the person, word for word
  facts: z.partialRecord(z.enum(FIELDS), Fact).optional(),
  // which of these are stand-ins
  samples: z.array(z.enum(FIELDS)).optional(),
  look: z.string().max(40).optional(),
  // the size of their own photo and the id it is placed by
  photo: z.object({ id: z.string().max(80), w: z.number(), h: z.number() }).optional(),
});
export type PieceBrief = z.infer<typeof PieceBrief>;

const label = (kind: PieceBrief["kind"], id: string) =>
  PIECE[kind].fields.find((f) => f.id === id)?.label ?? id;

// the facts as they are told to whoever draws; also what the person sees they said
export function factLines({ kind, facts = {} }: Pick<PieceBrief, "kind" | "facts">) {
  return Object.entries(facts).flatMap(([id, v]) => (v ? [`${label(kind, id)}: ${v}`] : []));
}

export function factsPrompt(p: PieceBrief) {
  const { kind, facts = {}, samples = [] } = p;
  const real = Object.fromEntries(
    Object.entries(facts).filter(([id]) => !samples.includes(id as (typeof FIELDS)[number])),
  );
  const stand = Object.fromEntries(samples.flatMap((id) => (facts[id] ? [[id, facts[id]]] : [])));
  const rows = [
    ...(factLines({ kind, facts: real }).length
      ? [
          "FACTS the client filled in, for this and what follows. Use each exactly as written:",
          ...factLines({ kind, facts: real }),
        ]
      : []),
    ...(factLines({ kind, facts: stand }).length
      ? [
          "STAND-INS until they have the real thing. Put them on the page exactly as written, never dress them up as real, and end your answer with one sentence that names what to replace:",
          ...factLines({ kind, facts: stand }),
        ]
      : []),
  ];
  return rows.join("\n");
}
