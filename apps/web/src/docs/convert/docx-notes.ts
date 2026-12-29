import {
  CommentRangeEnd,
  CommentRangeStart,
  CommentReference,
  Paragraph,
  type ParagraphChild,
  TextRun,
} from "docx";
import type { Piece } from "./notes";

// what was said about a stretch of the text, and the answers to it
export type Note = { by: string; at: Date; text: string };

// comments in the margin of the word file, answers under what they answer
export function wordNotes(threads: Note[][]) {
  let next = 0;
  // word numbers every one of them, answers too
  const ids = threads.map((notes) => notes.map(() => next++));
  const every = (at: number[] = []) => at.flatMap((t) => ids[t]!);
  return {
    around: (c: Piece, piece: ParagraphChild): ParagraphChild[] => [
      ...every(c.begins).map((id) => new CommentRangeStart(id)),
      piece,
      ...every(c.ends).flatMap((id) => [
        new CommentRangeEnd(id),
        new TextRun({ children: [new CommentReference(id)] }),
      ]),
    ],
    all: threads.flatMap((notes, t) =>
      notes.map((n, i) => ({
        id: ids[t]![i]!,
        ...(i && { parentId: ids[t]![0]! }),
        author: n.by,
        initials: n.by[0]!.toUpperCase(),
        date: n.at,
        children: n.text
          .split("\n")
          .map((line) => new Paragraph({ children: [new TextRun(line)] })),
      })),
    ),
  };
}
