import {
  type Facts,
  factsPrompt,
  missing,
  PIECE,
  type PieceBrief,
  type PieceKind,
  pieceOf,
  read,
} from "@arture/ai-client/piece";
import type { UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import { factsOf } from "./said";

// fetched once the chat is up, so the card is there the moment it is needed
export const cardModule = () => import("./card").then((m) => m.PieceCard);

export type Held = { text: string; kind: PieceKind; facts: Facts };

const real = ({ facts = {}, samples = [] }: PieceBrief): Facts =>
  Object.fromEntries(Object.entries(facts).filter(([id]) => !samples.some((s) => s === id)));
const fitting = (kind: PieceKind, facts: Facts): Facts =>
  Object.fromEntries(PIECE[kind].fields.flatMap(({ id }) => (facts[id] ? [[id, facts[id]]] : [])));

// the request as one text, for designers who hear nothing else
export const withFacts = ({ text, piece }: { text: string; piece?: PieceBrief | undefined }) =>
  piece?.facts ? `${text}\n\n${factsPrompt(piece)}` : text;

// a request for a piece whose facts nobody has said yet waits for the person, not for a model
export function usePiece(messages: readonly UIMessage[]) {
  const [held, setHeld] = useState<Held | null>(null);
  // of requests that never became part of the conversation
  const told = useRef<Facts>({});
  useEffect(() => void cardModule(), []);
  const known = (): Facts =>
    Object.assign(
      {},
      ...messages.flatMap((m) => {
        const f = m.role === "user" && factsOf(m.parts);
        return f ? [real(f)] : [];
      }),
      told.current,
    );
  return {
    held,
    close: () => setHeld(null),
    hold(text: string) {
      const kind = pieceOf(text);
      if (!kind || !missing(kind, text, known())) return false;
      setHeld({ text, kind, facts: fitting(kind, { ...known(), ...read(text, kind) }) });
      return true;
    },
    // what goes along with a request that need not wait: the facts of an earlier piece of this design
    brief(text: string): PieceBrief | undefined {
      const kind = pieceOf(text);
      if (!kind) return undefined;
      const facts = fitting(kind, { ...known(), ...read(text, kind) });
      return Object.keys(known()).length ? { kind, facts } : { kind };
    },
    filled(piece: PieceBrief) {
      told.current = { ...told.current, ...real(piece) };
      setHeld(null);
    },
  };
}
