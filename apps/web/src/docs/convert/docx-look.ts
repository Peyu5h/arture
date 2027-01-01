import { BorderStyle, type IPropertiesOptions, LevelFormat, LineRuleType, ShadingType } from "docx";
import { LOOKS, type Look } from "../looks";
import type { Ink } from "../nodes/look";

const INK = "1F1D1A";
const SOFT = "6B6760";

export const FILL = { note: "F4F2EC", tip: "EDF5EE", warning: "FBF3DF" } as const;
const EDGE = { note: "A8A399", tip: "4F9A63", warning: "C99A2E" } as const;
type Tone = keyof typeof FILL;

export const fill = (color: string) => ({ type: ShadingType.CLEAR, color: "auto", fill: color });
const edge = (color: string) => ({
  left: { style: BorderStyle.SINGLE, size: 18, space: 10, color },
});
// lines in the colour of the ground, for some air above and below the words
const air = (color: string) => {
  const line = { style: BorderStyle.SINGLE, size: 4, space: 6, color };
  return { top: line, bottom: line };
};
// what makes a paragraph part of a quote or a callout, whatever else it is
export const box = (kind: "quote" | Tone) =>
  kind === "quote"
    ? { border: edge("C9C4B8") }
    : { border: edge(EDGE[kind]), shading: fill(FILL[kind]) };

// the colours of the light page, which is what paper is
export const INK_HEX: Record<Ink, string> = {
  grey: "6B6760",
  red: "B3261E",
  orange: "9A5200",
  green: "2B6E3F",
  blue: "1F5FA8",
  purple: "7A3FA0",
};

export const HANG = 340;
export const inset = (level: number) => 380 + level * 380;
type Face = { font: string; color: string; bold: boolean };
const heading = (size: number, before: number, face: Face) => ({
  run: { size, ...face },
  paragraph: {
    spacing: { before, after: 100, line: 264, lineRule: LineRuleType.AUTO },
    keepNext: true,
  },
});
const BULLETS = ["•", "◦", "▪"];
const NUMBERS = [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN];
const levels = (
  of: (i: number) => { format: (typeof LevelFormat)["BULLET"] | string; text: string },
) =>
  Array.from({ length: 9 }, (_, level) => ({
    level,
    ...(of(level) as { format: "bullet"; text: string }),
    style: { paragraph: { indent: { left: inset(level), hanging: HANG } } },
  }));

export const numbers = (start: number) => ({
  reference: `numbers-${start}`,
  levels: levels((i) => ({ format: NUMBERS[i % 3]!, text: `%${i + 1}.` })).map((l) =>
    l.level ? l : { ...l, start },
  ),
});
export const bullets = {
  reference: "bullets",
  levels: levels((i) => ({ format: LevelFormat.BULLET, text: BULLETS[i % 3]! })),
};

const callout = (tone: Tone, name: string) => ({
  id: `Callout${name}`,
  name: `Callout ${name}`,
  basedOn: "Normal",
  paragraph: {
    border: { ...edge(EDGE[tone]), ...air(FILL[tone]) },
    shading: fill(FILL[tone]),
    indent: { left: 240 },
    spacing: { before: 200, after: 200 },
    contextualSpacing: true,
  },
});

// the styles of a file in the letters of a look
export const stylesIn = (look: Look): NonNullable<IPropertiesOptions["styles"]> => {
  const [head, text, color] = LOOKS[look].word;
  const face = { font: head, color, bold: look !== "warm" && look !== "editorial" };
  return {
    default: {
      document: {
        run: { font: text, size: 22, color: INK },
        paragraph: { spacing: { after: 140, line: 288, lineRule: LineRuleType.AUTO } },
      },
      title: {
        run: { size: look === "loud" ? 72 : 56, ...face },
        paragraph: {
          ...(look === "formal" && { alignment: "center" }),
          spacing: { after: 280, line: 264, lineRule: LineRuleType.AUTO },
        },
      },
      heading1: heading(34, 400, face),
      heading2: heading(27, 320, face),
      heading3: heading(23, 260, face),
      hyperlink: { run: { color: "9A3B1F", underline: { type: "single" } } },
    },
    paragraphStyles: [
      {
        id: "Quote",
        name: "Quote",
        basedOn: "Normal",
        run: { color: SOFT },
        paragraph: { ...box("quote"), indent: { left: 240 } },
      },
      callout("note", "Note"),
      callout("tip", "Tip"),
      callout("warning", "Warning"),
      {
        id: "Code",
        name: "Code",
        basedOn: "Normal",
        run: { font: "Consolas", size: 19 },
        paragraph: {
          border: air("F4F2EC"),
          shading: fill("F4F2EC"),
          spacing: { line: 264, lineRule: LineRuleType.AUTO, before: 200, after: 240 },
          indent: { left: 120 },
        },
      },
      {
        id: "Caption",
        name: "Caption",
        basedOn: "Normal",
        run: { size: 19, color: SOFT },
        paragraph: { alignment: "center", spacing: { after: 240 } },
      },
    ],
  };
};
