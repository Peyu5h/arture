import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  type IParagraphOptions,
  LevelFormat,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
} from "docx";
import { colorOf, DESIGN, type Design, PAPER } from "../designs";
import { FONTS, type FontId } from "../fonts";
import { type Entry, period, type Resume, reach, type Section, shown, webOf } from "../model";

const TWIP = 20;
const SOFT = "5C5C5C";

// one column whatever the design, in real paragraphs and lists, as forms that take word files want it
export function wordOf(r: Resume): Document {
  const d = DESIGN[r.look.design];
  const color = colorOf(r).slice(1);
  const size = Math.round(d.size * r.look.size * 2);
  const [w, h] = PAPER[r.look.paper];
  const [x, y] = d.margin;
  const edge = (w - 2 * x) * TWIP;
  const run = (text: string, font: FontId, more: object = {}) =>
    new TextRun({ text, font: FONTS[font].word, bold: FONTS[font].weight > 600, size, ...more });
  const kit: Kit = { d, color, size, edge, run, air: r.look.air * 240 };
  return new Document({
    creator: "Arture",
    title: r.person.name ? `${r.person.name}, resume` : "Resume",
    styles: { default: { document: { run: { font: FONTS[d.body].word, size } } } },
    numbering: {
      config: [
        {
          reference: "points",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              style: { paragraph: { indent: { left: 260, hanging: 220 } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: w * TWIP, height: h * TWIP },
            margin: { top: y * TWIP, bottom: y * TWIP, left: x * TWIP, right: x * TWIP },
          },
        },
        children: [...head(r, kit), ...shown(r).flatMap((s) => part(s, kit))],
      },
    ],
  });
}
export const writeWord = (r: Resume): Promise<Blob> => Packer.toBlob(wordOf(r));

type Kit = {
  d: Design;
  color: string;
  size: number;
  edge: number;
  air: number;
  run: (text: string, font: FontId, more?: object) => TextRun;
};

const linked = (link: string, child: TextRun) =>
  link ? new ExternalHyperlink({ link, children: [child] }) : child;

function head(r: Resume, { d, color, size, run }: Kit): Paragraph[] {
  const ink = ["bar", "band"].includes(d.header) || d.side ? color : "1B1B1B";
  const look: IParagraphOptions = d.header === "centre" ? { alignment: AlignmentType.CENTER } : {};
  const { name, headline } = r.person;
  const contacts = reach(r.person).flatMap((c, i) => [
    ...(i ? [run("  ·  ", d.body)] : []),
    linked(c.link ?? "", run(c.text, d.body)),
  ]);
  return [
    ...(name
      ? [
          new Paragraph({
            ...look,
            children: [
              run(d.named.caps ? name.toUpperCase() : name, d.top, {
                size: d.named.size * 2,
                color: ink,
              }),
            ],
          }),
        ]
      : []),
    ...(headline
      ? [
          new Paragraph({
            ...look,
            children: [run(headline, d.body, { size: Math.round(size * 1.18) })],
          }),
        ]
      : []),
    ...(contacts.length
      ? [new Paragraph({ ...look, spacing: { before: 60 }, children: contacts })]
      : []),
  ];
}

function part(s: Section, k: Kit): Paragraph[] {
  const { d, color, size, run, air } = k;
  const caps = d.title === "across" || d.title === "caps";
  const big = d.title === "big" ? 1.5 : caps ? 0.95 : 1.2;
  const title = new Paragraph({
    heading: "Heading1",
    keepNext: true,
    spacing: { before: Math.round(air * 1.4), after: Math.round(air * 0.35) },
    ...((d.title === "rule" || d.title === "across") && {
      border: {
        bottom: {
          style: BorderStyle.SINGLE,
          size: 4,
          space: 2,
          color: d.title === "rule" ? "C9C9C9" : color,
        },
      },
    }),
    children: [
      run(caps ? s.title.toUpperCase() : s.title, d.head, { size: Math.round(size * big), color }),
    ],
  });
  if (s.shape === "text") {
    const text = s.text.trim().split("\n");
    return [title, ...text.map((t) => new Paragraph({ children: [run(t, d.body)] }))];
  }
  if (s.shape === "groups") {
    const list = s.groups.map(
      (g) =>
        new Paragraph({
          spacing: { after: 40 },
          children: [
            ...(g.label ? [run(`${g.label}: `, d.strong)] : []),
            run(g.items.trim(), d.body),
          ],
        }),
    );
    return [title, ...list];
  }
  return [title, ...s.entries.flatMap((e, i) => entry(e, k, !i))];
}

function entry(e: Entry, { d, run, edge, air }: Kit, first: boolean): Paragraph[] {
  const byPlace = d.first === "place" && e.place;
  const top = byPlace ? e.place : e.title || e.place;
  const beside = byPlace ? e.where : [e.title && e.place, e.where].filter(Boolean).join(", ");
  const when = period(e);
  const points = e.points.filter((p) => p.trim());
  const more = [byPlace ? e.title : "", ...e.text.trim().split("\n")].filter(Boolean);
  const keep = points.length > 0 || more.length > 0;
  return [
    new Paragraph({
      keepNext: keep,
      spacing: { before: first ? 0 : Math.round(air * 0.7) },
      tabStops: [{ type: TabStopType.RIGHT, position: edge }],
      children: [
        linked(webOf(e.link), run(top, d.strong)),
        ...(beside ? [run(`, ${beside}`, d.body, { color: SOFT })] : []),
        ...(when ? [run(`\t${when}`, d.body, { color: SOFT })] : []),
      ],
    }),
    ...more.map((t) => new Paragraph({ keepNext: points.length > 0, children: [run(t, d.body)] })),
    ...points.map(
      (p) =>
        new Paragraph({
          numbering: { reference: "points", level: 0 },
          spacing: { before: 30 },
          children: [run(p.trim(), d.body)],
        }),
    ),
  ];
}
