import { cellName } from "../a1";
import { addressOf, LONGEST } from "../note";
import type { Sheet } from "../sheet";
import { all, encoded, HEAD, type Node, words } from "./xml";

const COLOURED = "#ffffe1";
// what newer files put before the words of a talk for older programs
const TALK = /^\[Threaded comment\][\s\S]*?\n\s*Comment:\s*/i;

// the words about cells, by the names of the cells
export function notesIn(root: Node): Map<string, string> {
  const out = new Map<string, string>();
  for (const c of all(root, "comment")) {
    const text = words([...all(c, "t")].map((t) => t.text).join(""))
      .replace(TALK, "")
      .trim();
    if (c.at.ref && text) out.set(c.at.ref, text.slice(0, LONGEST.text));
  }
  return out;
}
// where the cells of a page lead; to is the address of a link by its name in the file
export function linksIn(page: Node | undefined, to: (id: string) => string | undefined) {
  const out = new Map<string, string>();
  for (const h of page ? all(page, "hyperlink") : []) {
    const link = h.at.id && addressOf(to(h.at.id) ?? "");
    if (h.at.ref && link) out.set(h.at.ref, link);
  }
  return out;
}

export const notesOut = (sheet: Sheet) => {
  const notes = sheet.notes.filter((n) => n.text).sort((a, b) => a.r - b.r || a.c - b.c);
  if (!notes.length) return null;
  return {
    words: `${HEAD}<comments xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><authors><author></author></authors><commentList>${notes
      .map(
        (n) =>
          `<comment ref="${cellName(n)}" authorId="0"><text><r><t xml:space="preserve">${encoded(n.text!)}</t></r></text></comment>`,
      )
      .join("")}</commentList></comments>`,
    // excel shows words only where a box for them is drawn
    boxes: `<xml xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><v:shapetype id="_x0000_t202" coordsize="21600,21600" o:spt="202" path="m,l,21600r21600,l21600,xe"><v:stroke joinstyle="miter"/><v:path gradientshapeok="t" o:connecttype="rect"/></v:shapetype>${notes
      .map(
        ({ r, c }, i) =>
          `<v:shape id="_x0000_s${1025 + i}" type="#_x0000_t202" style="position:absolute;visibility:hidden" fillcolor="${COLOURED}" o:insetmode="auto"><v:fill color2="${COLOURED}"/><v:path o:connecttype="none"/><v:textbox/><x:ClientData ObjectType="Note"><x:MoveWithCells/><x:SizeWithCells/><x:Anchor>${c + 1},15,${Math.max(0, r - 1)},10,${c + 3},15,${r + 4},4</x:Anchor><x:AutoFill>False</x:AutoFill><x:Row>${r}</x:Row><x:Column>${c}</x:Column></x:ClientData></v:shape>`,
      )
      .join("")}</xml>`,
  };
};
