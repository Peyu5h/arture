import { toast } from "@arture/ui";
import { createContext, useContext } from "react";
import type { Card } from "@/components/cards";
import type { LocalFile } from "@/lib/blobs";
import { type DocStart, leaveAsk, leaveFirst, type PhotoJob } from "@/lib/first-ask";
import { type LocalDoc, localDocs, UNTITLED } from "@/lib/local-docs";
import { SHEET_STARTS, type SheetStart } from "@/sheet/start-list";
import { handOver, isFootage, isTable, isWriting } from "@/video/handoff";

const plainName = (file: string, otherwise: string) => file.replace(/\.\w+$/, "") || otherwise;
// a short first line is the name of the document
function textFile(text: string) {
  const [first = "", ...more] = text.split("\n");
  const named = first.length <= 80 && !/^\s*([-*+#>|]|\d+[.)])\s/.test(first);
  return new File([named ? `# ${first}\n\n${more.join("\n")}` : text], "Notes.md");
}
const named = (s: SheetStart) => SHEET_STARTS.find((x) => x.id === s)!.label;
type Shape = { w: number; h: number };

// every way to begin something: each makes the document and opens its editor
export function maker(open: (doc: LocalDoc) => void) {
  // arture names a design once it knows what it made
  const design = ({ w, h }: Shape, ask?: string, deck?: "deck") => {
    const doc = localDocs.create(w, h);
    if (deck) localDocs.update(doc.id, { deck: true });
    if (ask) leaveAsk(doc.id, ask);
    open(doc);
  };
  const template = (t: Pick<Card, "slug" | "title" | "w" | "h">) =>
    open(localDocs.create(t.w, t.h, t.title, t.slug));
  const video = (
    { w, h }: Shape,
    from: { ask?: string; files?: File[]; template?: string; title?: string } = {},
  ) => {
    const named = from.files?.find(isFootage)?.name;
    const title = from.title ?? (named && plainName(named, "Video"));
    const doc = localDocs.createVideo({ w, h, ...(title && { title }) });
    if (from.ask) leaveAsk(doc.id, from.ask);
    if (from.template) leaveFirst(doc.id, `template ${from.template}`);
    if (from.files) handOver(doc.id, from.files);
    open(doc);
  };
  const doc = (from: { start?: DocStart; file?: File; text?: string } = {}) => {
    const file = from.file ?? (from.text && textFile(from.text));
    const made = localDocs.createDoc(file ? { title: plainName(file.name, "Document") } : {});
    if (from.start) leaveFirst(made.id, from.start);
    if (file) handOver(made.id, [file]);
    open(made);
  };
  const sheet = (from: { start?: SheetStart; file?: File; text?: string } = {}) => {
    const file = from.file ?? (from.text && new File([from.text], "Pasted rows.csv"));
    const made = localDocs.createSheet({
      ...(file && { title: plainName(file.name, "Sheet") }),
      ...(from.start && from.start !== "blank" && { title: named(from.start) }),
    });
    if (from.start && from.start !== "blank") leaveFirst(made.id, from.start);
    if (file) handOver(made.id, [file]);
    open(made);
  };
  // the photo fills a page of its own size or another one, or lies whole on it inside a margin
  const photo = (
    f: LocalFile,
    to: { size?: Shape; margin?: number; job?: PhotoJob; ask?: string },
  ) => {
    const { w, h } = to.size ?? { w: f.width, h: f.height };
    const image = {
      sha: f.sha,
      w: f.width,
      h: f.height,
      ...(to.margin !== undefined && { margin: to.margin }),
    };
    const made = localDocs.create(w, h, plainName(f.name, "Photo"), undefined, [image]);
    if (to.job) leaveFirst(made.id, to.job);
    if (to.ask) leaveAsk(made.id, to.ask);
    open(made);
  };

  // pictures become a design with one page each, with footage they become a video, and a word
  // or markdown file becomes a document, a table a sheet; other kinds are named honestly
  const files = async (list: Iterable<File> | null) => {
    const all = [...(list ?? [])];
    if (!all.length) return;
    const { isImageFile, storeFile } = await import("@/lib/store-file");
    const known = (f: File) => isFootage(f) || isWriting(f) || isTable(f) || isImageFile(f);
    const strange = all.find((f) => !known(f));
    if (strange)
      toast(`${kindOf(strange)} cannot be opened yet`, {
        description: "Pictures, video, sound, Excel, CSV, Word, Markdown and text files can.",
      });
    if (all.some(isFootage))
      return video(
        { w: 1920, h: 1080 },
        { files: all.filter((f) => isFootage(f) || isImageFile(f)) },
      );
    const table = all.find(isTable);
    if (table) {
      if (all[1])
        toast(`Only ${table.name} was opened`, { description: "Sheets open one at a time." });
      return sheet({ file: table });
    }
    const writing = all.filter(isWriting);
    if (writing[0]) {
      if (writing[1])
        toast(`Only ${writing[0].name} was opened`, {
          description: "Documents open one at a time.",
        });
      return doc({ file: writing[0] });
    }
    const pictures = all.filter(isImageFile);
    const stored = (await Promise.all(pictures.map(storeFile))).flatMap((r) => {
      if (typeof r !== "string") return [r];
      toast("Could not import file", { description: r });
      return [];
    });
    const [first] = stored;
    if (!first) return;
    if (stored.length === 1) return photo(first, {});
    const images = stored.map((f) => ({ sha: f.sha, w: f.width, h: f.height }));
    const title = plainName(first.name, UNTITLED);
    open(localDocs.create(first.width, first.height, title, undefined, images));
  };
  return { design, template, video, doc, sheet, photo, files };
}

export type Maker = ReturnType<typeof maker> & {
  // the form for a size of one's own
  ownSize: () => void;
  pickPhoto: () => void;
  pickFiles: () => void;
};
export const MakerContext = createContext<Maker | null>(null);
export const useMaker = () => useContext(MakerContext)!;

const KINDS: [RegExp, string][] = [
  [/\.pdf$/i, "PDF files"],
  [/\.(pptx?|key|odp)$/i, "Presentation files"],
  [/\.(doc|odt|rtf|pages)$/i, "Word files other than .docx"],
  [/\.(xls|xlsb|ods|numbers)$/i, "Spreadsheets other than .xlsx and .csv"],
  [/\.svg$/i, "SVG files"],
  [/\.(hei[cf]|tiff?|bmp|dng|raw|cr2|nef|psd|ai|fig|sketch)$/i, "Pictures of this kind"],
  [/\.(zip|rar|7z)$/i, "Archives"],
];
const kindOf = (f: File) => KINDS.find(([re]) => re.test(f.name))?.[1] ?? "This kind of file";
