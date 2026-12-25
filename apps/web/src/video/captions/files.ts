import { toast } from "@arture/ui";
import {
  captionsOf,
  captionText,
  type Line,
  readSubtitles,
  type SubtitleKind,
  writeSubtitles,
} from "@arture/video";
import { download, safeName } from "@/editor/export/files";
import { localDocs } from "@/lib/local-docs";
import type { Session } from "../session";

export const SUBTITLES = ".srt,.vtt,text/vtt,application/x-subrip";
export const isSubtitles = (f: File) => /\.(srt|vtt)$/i.test(f.name);

// old subtitle files are often in the letters of their country's windows; western is the usual one
function decoded(bytes: Uint8Array) {
  const mark = (bytes[0]! << 8) | bytes[1]!;
  if (mark === 0xfffe) return new TextDecoder("utf-16le").decode(bytes);
  if (mark === 0xfeff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

// puts lines on the caption track in place of what is there
export function putCaptions(session: Session, lines: readonly Line[]) {
  const r = session.apply("Add captions", [
    { op: "add_captions", replace: true, lines: lines.map((l) => ({ ...l })) },
  ]);
  if (r.errors[0]) return { ok: false as const, error: r.errors[0].message };
  // one is selected, so how they all look is there to be changed
  const first = captionsOf(session.tl).find((c) => captionText(c));
  if (first) session.tl.select([first.id]);
  return { ok: true as const };
}

export async function openSubtitles(session: Session, file: File) {
  const text = decoded(new Uint8Array(await file.arrayBuffer()));
  const read = readSubtitles(text, session.tl.store.project.fps);
  const r = read.ok ? putCaptions(session, read.lines) : read;
  if (!r.ok) toast(`${file.name} was not added`, { description: r.error });
  return r.ok;
}

export function saveSubtitles(session: Session, kind: SubtitleKind) {
  const text = writeSubtitles(kind, captionsOf(session.tl), session.tl.store.project.fps);
  const name = `${safeName(localDocs.get(session.id)?.title ?? "captions")}.${kind}`;
  const type = kind === "vtt" ? "text/vtt" : "application/x-subrip";
  return download([{ name, blob: new Blob([text], { type }) }], name);
}
