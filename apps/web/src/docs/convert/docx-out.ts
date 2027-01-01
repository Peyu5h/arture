import type { JSONContent } from "@tiptap/core";
import {
  AlignmentType,
  CheckBox,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  ImageRun,
  type IParagraphOptions,
  Paragraph,
  type ParagraphChild,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { Look } from "../looks";
import type { Ink } from "../nodes/look";
import { pageName } from "../nodes/page-link";
import { box, bullets, fill, HANG, INK_HEX, inset, numbers, stylesIn } from "./docx-look";
import { wordFormula } from "./docx-math";
import { type Note, wordNotes } from "./docx-notes";
import type { Piece } from "./notes";

export type Shot = { data: Uint8Array; type: "png" | "jpg" | "gif"; w: number; h: number };
// pictures are read before the text is written, so the rest is plain work
export type Shots = Map<JSONContent, Shot>;

type Tone = "note" | "tip" | "warning";
type Place = {
  // how deep in lists, -1 outside of one
  level: number;
  box?: "quote" | Tone;
  cell?: "head" | "body";
};

const A4 = { width: 11906, height: 16838 };
const LETTER = { width: 12240, height: 15840 };
const MARGIN = 1304;
const HEADINGS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3];
const kids = (n: JSONContent) => n.content ?? [];
const SIDES = {
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};
const side = (n: JSONContent) => {
  const alignment = SIDES[n.attrs?.align as keyof typeof SIDES];
  return alignment && { alignment };
};
const SIDES_OF_TABLE = ["top", "bottom", "left", "right", "insideHorizontal", "insideVertical"];
type Block = Paragraph | Table | TableOfContents;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

const has = (n: JSONContent, type: string): boolean =>
  n.type === type || kids(n).some((c) => has(c, type));

export function toDocx(
  title: string,
  doc: JSONContent,
  shots: Shots = new Map(),
  opts: { letter?: boolean; cover?: Shot | null; look?: Look; notes?: Note[][] } = {},
) {
  const page = opts.letter ? LETTER : A4;
  const column = page.width - MARGIN * 2;
  const starts = new Set([1]);
  let instance = 0;
  const notes = wordNotes(opts.notes ?? []);

  const run = (n: JSONContent, p: Place): TextRun => {
    if (n.type === "hardBreak") return new TextRun({ break: 1 });
    const has = (type: string) => n.marks?.some((m) => m.type === type);
    const ink = n.marks?.find((m) => m.type === "ink")?.attrs?.ink as Ink | undefined;
    return new TextRun({
      text: n.text ?? "",
      // left out when off, or it would take the bold away from a heading
      ...((has("bold") || p.cell === "head") && { bold: true }),
      ...(has("italic") && { italics: true }),
      ...(has("strike") && { strike: true }),
      ...(has("underline") && { underline: {} }),
      ...(ink && { color: INK_HEX[ink] }),
      ...(has("highlight") && { highlight: "yellow" as const }),
      ...(has("code") && { font: "Consolas", size: 20, shading: fill("EFECE4") }),
      ...(has("link") && { style: "Hyperlink" }),
    });
  };
  const words = (n: JSONContent, p: Place): ParagraphChild[] =>
    kids(n).flatMap((one) => {
      if (one.type === "formula") return [wordFormula(String(one.attrs?.tex))];
      const c = one.type === "pageLink" ? pageName(one) : one;
      const link = c.marks?.find((m) => m.type === "link")?.attrs?.href as string | undefined;
      const piece = link ? new ExternalHyperlink({ link, children: [run(c, p)] }) : run(c, p);
      return notes.around(c, piece);
    });

  const around = (p: Place, styled = false): IParagraphOptions => ({
    ...(p.cell && { spacing: { after: 40 } }),
    ...(p.box && !styled && box(p.box)),
    ...(p.level >= 0 && { indent: { left: inset(p.level) + (p.box ? 240 : 0) } }),
  });
  const styleOf = (p: Place) =>
    !p.box || p.level >= 0 ? null : p.box === "quote" ? "Quote" : `Callout${cap(p.box)}`;

  const picture = (n: JSONContent, p: Place, caption: ParagraphChild[]) => {
    const shot = shots.get(n);
    const { w, h, width = 100, alt, title: name } = n.attrs ?? {};
    const out: Paragraph[] = [];
    if (shot) {
      const px = Math.round(((column / 15) * width) / 100 / (p.cell ? 3 : 1));
      const k = Math.min(px / (shot.w || w), 820 / (shot.h || h));
      const text = String(alt || name || "Picture");
      out.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          keepNext: caption.length > 0,
          spacing: { before: 120, after: caption.length ? 80 : 200 },
          children: [
            new ImageRun({
              type: shot.type,
              data: shot.data,
              transformation: { width: Math.round(shot.w * k), height: Math.round(shot.h * k) },
              altText: { name: text, title: text, description: text },
            }),
          ],
        }),
      );
    }
    if (caption.length) out.push(new Paragraph({ style: "Caption", children: caption }));
    return out;
  };

  const list = (n: JSONContent, p: Place) => {
    const level = Math.min(p.level + 1, 8);
    const start = Number(n.attrs?.start ?? 1);
    starts.add(start);
    const at = { level, instance: ++instance };
    return kids(n).flatMap((item) => {
      const [first, ...rest] = kids(item);
      const inside: Place = { ...p, level };
      const task = item.type === "taskItem";
      const numbering =
        n.type === "orderedList"
          ? { reference: `numbers-${start}`, ...at }
          : { reference: "bullets", ...at };
      const spacing = { after: 60 };
      const head = new Paragraph({
        ...around(inside),
        ...(task
          ? {
              indent: { left: inset(level), hanging: HANG },
              tabStops: [{ type: "left", position: inset(level) }],
            }
          : { numbering }),
        spacing,
        children: [
          ...(task
            ? [new CheckBox({ checked: !!item.attrs?.checked }), new TextRun({ text: "\t" })]
            : []),
          ...(first ? words(first, inside) : []),
        ],
      });
      return [head, ...blocks(rest, inside)];
    });
  };

  const table = (n: JSONContent, p: Place) => {
    const rows = kids(n);
    const widths = kids(rows[0] ?? {}).flatMap((c) =>
      Array.from(
        { length: c.attrs?.colspan ?? 1 },
        (_, i) => c.attrs?.colwidth?.[i] as number | null,
      ),
    );
    const known = widths.reduce<number>((t, w) => t + (w ?? 0), 0) * 15;
    const open = widths.filter((w) => !w).length;
    // columns nobody sized share what is left, and a table never leaves the page
    const share = open ? Math.max(1200, (column - known) / open) : 0;
    const raw = widths.map((w) => (w ? w * 15 : share));
    const k = Math.min(1, column / raw.reduce((a, b) => a + b, 0));
    const columnWidths = raw.map((w) => Math.round(w * k));
    return new Table({
      columnWidths,
      width: { size: columnWidths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
      margins: { top: 70, bottom: 50, left: 110, right: 110 },
      borders: Object.fromEntries(
        SIDES_OF_TABLE.map((s) => [s, { style: "single", size: 4, color: "D5D0C4" }]),
      ),
      rows: rows.map((r) => {
        const cells = kids(r);
        return new TableRow({
          // written only when true: some readers take the bare presence of the mark for a yes
          ...(cells.length > 0 &&
            cells.every((c) => c.type === "tableHeader") && { tableHeader: true }),
          cantSplit: true,
          children: cells.map((c, i) => {
            const head = c.type === "tableHeader";
            return new TableCell({
              columnSpan: c.attrs?.colspan ?? 1,
              rowSpan: c.attrs?.rowspan ?? 1,
              width: { size: columnWidths[i] ?? 1200, type: WidthType.DXA },
              ...(head && { shading: fill("F4F2EC") }),
              children: inside(c, { ...p, level: -1, cell: head ? "head" : "body" }),
            });
          }),
        });
      }),
    });
  };

  // columns of a page, as a table nobody sees
  const columns = (n: JSONContent, p: Place) => {
    const all = kids(n);
    const wide = Math.round(column / all.length);
    const none = { style: "none", size: 0, color: "auto" } as const;
    return new Table({
      columnWidths: all.map(() => wide),
      width: { size: wide * all.length, type: WidthType.DXA },
      margins: { left: 0, right: 240 },
      borders: Object.fromEntries(SIDES_OF_TABLE.map((s) => [s, none])),
      rows: [
        new TableRow({
          children: all.map(
            (c) =>
              new TableCell({
                width: { size: wide, type: WidthType.DXA },
                children: inside(c, { ...p, level: -1 }),
              }),
          ),
        }),
      ],
    });
  };

  const block = (n: JSONContent, p: Place): Block[] => {
    switch (n.type) {
      case "heading":
        return [
          new Paragraph({
            heading: HEADINGS[(n.attrs?.level ?? 1) - 1] ?? HeadingLevel.HEADING_3,
            ...around(p),
            ...side(n),
            children: words(n, p),
          }),
        ];
      case "bulletList":
      case "orderedList":
      case "taskList":
        return list(n, p);
      case "blockquote":
        return blocks(kids(n), { ...p, box: "quote" });
      case "callout":
        return blocks(kids(n), { ...p, box: (n.attrs?.tone as Tone) ?? "note" });
      case "toggle": {
        // word has nothing that folds: the line, and what was under it moved in
        const [first, ...rest] = kids(n);
        return [
          ...blocks(first ? [first] : [], p),
          ...blocks(rest, { ...p, level: Math.max(0, p.level + 1) }),
        ];
      }
      case "codeBlock": {
        // a comment parts the text into pieces
        const children = kids(n).flatMap((c: Piece) => {
          const lines = (c.text ?? "").split("\n");
          return lines.flatMap((text, i) => {
            const begins = i ? [] : (c.begins ?? []);
            const ends = i === lines.length - 1 ? (c.ends ?? []) : [];
            return notes.around({ begins, ends }, new TextRun({ text, ...(i && { break: 1 }) }));
          });
        });
        return [new Paragraph({ style: "Code", children })];
      }
      case "horizontalRule":
        return [new Paragraph({ thematicBreak: true, spacing: { before: 120, after: 240 } })];
      case "table":
        // without a line between them word joins two tables into one
        return [table(n, p), new Paragraph({ spacing: { after: 60 } })];
      case "columns":
        return [columns(n, p), new Paragraph({ spacing: { after: 60 } })];
      case "contents":
        return [new TableOfContents("Contents", { hyperlink: true, headingStyleRange: "1-3" })];
      case "equation":
        return [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 160 },
            children: [wordFormula(String(n.attrs?.tex))],
          }),
        ];
      case "picture":
        return picture(n, p, words(n, p));
      case "design":
        return picture(n, p, [new TextRun({ text: String(n.attrs?.title ?? "") })]);
      default: {
        const style = styleOf(p);
        return [
          new Paragraph({
            ...(style && { style }),
            ...around(p, !!style),
            ...side(n),
            children: words(n, p),
          }),
        ];
      }
    }
  };
  const blocks = (nodes: JSONContent[], p: Place) => nodes.flatMap((n) => block(n, p));
  // a cell holds no contents of the page, and word wants a paragraph at its end
  const inside = (cell: JSONContent, p: Place) => {
    const all = blocks(kids(cell), p).filter(
      (b): b is Exclude<Block, TableOfContents> => !(b instanceof TableOfContents),
    );
    return all.at(-1) instanceof Paragraph ? all : [...all, new Paragraph({})];
  };

  const cover = opts.cover;
  const wide = column / 15;
  const children = [
    ...(cover
      ? [
          new Paragraph({
            spacing: { after: 320 },
            children: [
              new ImageRun({
                type: cover.type,
                data: cover.data,
                transformation: { width: wide, height: Math.round((wide * cover.h) / cover.w) },
                altText: { name: "Cover", title: "Cover", description: "" },
              }),
            ],
          }),
        ]
      : []),
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: title })] }),
    ...blocks(kids(doc), { level: -1 }),
  ];
  return new Document({
    title,
    creator: "Arture",
    // word asks once and then fills the contents in
    ...(has(doc, "contents") && { features: { updateFields: true } }),
    ...(notes.all.length && { comments: { children: notes.all } }),
    styles: stylesIn(opts.look ?? "plain"),
    numbering: { config: [bullets, ...[...starts].map(numbers)] },
    sections: [
      {
        properties: {
          page: {
            size: page,
            margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
          },
        },
        children,
      },
    ],
  });
}
