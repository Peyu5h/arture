import { wantsDeck } from "@/editor/ask/brief";
import { SHOWCASES } from "@/editor/ask/showcase";

export const KINDS = ["Design", "Slides", "Video", "Doc", "Sheet", "Photo"] as const;
export type Kind = (typeof KINDS)[number];

type Example = { title: string; note: string; prompt: string; picture?: string };
const shown = (...ids: string[]) =>
  ids.map((id): Example => {
    const { title, note, prompt } = SHOWCASES.find((s) => s.id === id)!;
    return { title, note, prompt, picture: `/showcase/${id}.webp` };
  });

// what the box says and offers for each kind; a doc has no agent yet, so it takes text as it is
export const BOX: Record<Kind, { label: string; hint: string; go: string; examples: Example[] }> = {
  Design: {
    label: "Describe what to make",
    hint: "Describe a design, for example a warm, minimal poster for a weekend sale",
    go: "Make it with Arture",
    examples: shown("runner", "festival", "coffee", "wedding"),
  },
  Slides: {
    label: "Describe the slides",
    hint: "Say what the slides are about, for example how a city can plant more trees",
    go: "Make the slides with Arture",
    examples: [
      ...shown("deck"),
      {
        title: "Science lesson",
        note: "For a class",
        prompt: "A lesson on how volcanoes work, for nine year olds",
      },
      {
        title: "Quarterly update",
        note: "For a team",
        prompt:
          "A quarterly update for a small design studio: what shipped, the numbers, what is next",
      },
      {
        title: "How to plant a street tree",
        note: "Step by step",
        prompt: "How to plant a street tree and keep it alive for its first year, step by step",
      },
    ],
  },
  Video: {
    label: "Describe the video",
    hint: "Say what the video shows or says, for example a countdown to our open day",
    go: "Make the video with Arture",
    examples: [
      {
        title: "Opening title",
        note: "One line after another",
        prompt: "An opening title for the Mill Square market, Saturdays 8 to 1",
      },
      {
        title: "Announcement",
        note: "A few words at a time",
        prompt: "The reading room is open late on Fridays, until 9",
      },
      {
        title: "Countdown",
        note: "One big number a second",
        prompt: "A countdown from 5 to 1, one big number a second",
      },
    ],
  },
  Doc: {
    label: "Text for the document",
    hint: "Paste notes or start typing. It opens as a document, Markdown included",
    go: "Open as a document",
    examples: [],
  },
  Sheet: {
    label: "Rows for the sheet",
    hint: "Paste a table or type rows with commas between. It opens as a sheet",
    go: "Open as a sheet",
    examples: [],
  },
  Photo: {
    label: "Describe the photo edit",
    hint: "Say what to do with your photo, for example put it on a plain sand background",
    go: "Edit it with Arture",
    examples: [
      {
        title: "Plain background",
        note: "Keeps the subject",
        prompt: "Remove the background and put the subject on a plain, warm sand colour",
      },
      {
        title: "Tidy it up",
        note: "Light and sharpness",
        prompt: "Make this photo sharper and brighter, keep it natural",
      },
      {
        title: "Into a sale post",
        note: "Photo, words and a price",
        prompt: "Turn this photo into a sale post, 20 percent off this weekend",
      },
    ],
  },
};

// the first questions: each has an answer from the start, so nobody has to
export const SLIDES_FOR = [
  "For anyone",
  "For a pitch",
  "For a lesson",
  "For a report",
  "For a talk",
] as const;
export const SLIDE_COUNTS = ["Any length", "5 slides", "8 slides", "12 slides"] as const;
export const LENGTHS = ["Any length", "6 seconds", "15 seconds", "30 seconds", "1 minute"] as const;

export function slidesAsk(text: string, whom: string, count: string, outline: boolean) {
  if (outline) return `Slides from this outline, its points in their order:\n${text}`;
  const about = [
    count !== SLIDE_COUNTS[0] && count,
    whom !== SLIDES_FOR[0] && whom.toLowerCase(),
  ].filter(Boolean);
  if (!about.length) return wantsDeck(text, true) ? text : `Slides: ${text}`;
  const start = about.join(" ");
  return `${start.startsWith("for") ? `Slides ${start}` : start}: ${text}`;
}

export const videoAsk = (text: string, length: string) =>
  length === LENGTHS[0] ? text : `${text}\nLength: ${length}`;
