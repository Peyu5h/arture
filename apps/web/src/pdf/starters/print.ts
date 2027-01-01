import type { Block, Spec } from "@arture/pdf/write";

const A4_WIDE: [number, number] = [841.89, 595.28];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ticked = (what: string) => [what, "[]", "[]", ""];

export const handover: Spec = {
  title: "Handing over a flat",
  blocks: [
    {
      title: "Handing over a flat",
      under: "Walk through it together, in daylight, and fill this in as you go.",
    },
    {
      ask: [
        { label: "Address", w: 2 },
        "On",
        { label: "This is for", options: ["Moving in", "Moving out"] },
      ],
    },
    { ask: ["Gives it", "Takes it"] },
    { part: "Room by room" },
    {
      table: ["Room", "Good", "Look", "What we saw"],
      widths: [1.5, 0.5, 0.5, 3.4],
      rows: [
        "Hall",
        "Kitchen",
        "Stove and oven",
        "Fridge",
        "Living room",
        "Bedroom",
        "Bathroom",
        "Windows and blinds",
        "Doors and locks",
        "Floors",
        "Heating",
        "Cellar",
      ].map(ticked),
    },
    "page",
    { part: "Meters" },
    {
      table: ["Meter", "Number", "Shows"],
      widths: [1, 1.6, 1.2],
      rows: [
        ["Power", "", ""],
        ["Gas", "", ""],
        ["Water, cold", "", ""],
        ["Water, warm", "", ""],
      ],
    },
    { part: "Keys" },
    { ask: ["Front door", "Flat", "Letter box", "Others"] },
    { ask: [{ label: "To be put right, by whom and by when", lines: 3 }] },
    { sign: ["Gives it", "Takes it"] },
  ],
};

const week = (rows: string[]): Block => ({
  table: ["", ...DAYS],
  widths: [3.4, ...DAYS.map(() => 0.62)],
  rows: rows.map((r) => [r, ...DAYS.map(() => "[]")]),
});
export const opening: Spec = {
  title: "Opening and closing",
  blocks: [
    {
      title: "Opening and closing",
      under: "Print one a week and hang it by the door. Tick it when it is done, not before.",
    },
    { ask: ["Week of", "Shift lead"] },
    { part: "Before we open" },
    week([
      "Alarm off, lights on",
      "Heating or air at 20 degrees",
      "Coffee machine rinsed and warm",
      "Fridges between 2 and 5 degrees",
      "Tables wiped, chairs straight",
      "Change in the till counted",
      "Sign turned to open",
    ]),
    { part: "After we close" },
    week([
      "Sign turned to closed",
      "Till counted and written down",
      "Food covered, dated, put away",
      "Machines off and cleaned",
      "Floor swept and mopped",
      "Bins out",
      "Windows shut, alarm on",
    ]),
    { ask: [{ label: "For whoever comes tomorrow", lines: 3 }] },
  ],
};

export const visit: Spec = {
  title: "Site visit",
  blocks: [
    { title: "Site visit" },
    { ask: [{ label: "Place", w: 2 }, "Date", "Time", "Weather"] },
    { ask: [{ label: "Who was there", w: 1 }] },
    { part: "What we looked at" },
    {
      table: ["What", "Fine", "Not yet", "Note"],
      widths: [2.1, 0.5, 0.65, 2.6],
      rows: [
        "Ways in and out are clear",
        "Helmets, boots and vests worn",
        "Ladders and scaffold tagged",
        "Cables off the ground",
        "Openings covered or fenced",
        "First aid box full",
        "Fire extinguishers in date",
        "Material stored dry",
        "Waste sorted and taken away",
      ].map(ticked),
    },
    { part: "How far the work is" },
    {
      ask: [
        { label: "Done since the last visit", lines: 3 },
        { label: "Holding us up", lines: 3 },
      ],
    },
    { part: "To do" },
    { table: ["What", "Who", "By"], widths: [3, 1.2, 0.9], rows: 3 },
    { sign: ["Written by", "Read by"] },
  ],
};

export const certificate: Spec = {
  title: "Certificate",
  size: A4_WIDE,
  frame: true,
  blocks: [
    { gap: 62 },
    { middle: "Certificate", size: 58 },
    { gap: 16 },
    { middle: "We are glad to say that", size: 17, italic: true },
    { gap: 12 },
    { ask: [{ label: "Name", value: "Full name", big: true }] },
    { gap: 2 },
    { middle: "has finished the course, with patience and good humour", size: 17, italic: true },
    { gap: 12 },
    { ask: [{ label: "Course", w: 2 }, "Hours", "Finished on"] },
    { gap: 34 },
    { sign: ["Teacher", "Head of the school"] },
  ],
};

export const voucher: Spec = {
  title: "Voucher",
  size: [595.28, 330],
  frame: true,
  blocks: [
    { middle: "A present for you", size: 40 },
    { gap: 6 },
    { middle: "Bring this along and choose what you like.", size: 14, italic: true },
    { gap: 12 },
    { ask: ["For", "From", "Worth"] },
    { ask: ["Number", "Use it by", "Where"] },
  ],
};

export const planner: Spec = {
  title: "Week planner",
  size: A4_WIDE,
  blocks: [
    {
      ask: [
        { label: "Week of", w: 1 },
        { label: "The one thing that matters", w: 3 },
      ],
    },
    { ask: ["Monday", "Tuesday", "Wednesday", "Thursday"].map((label) => ({ label, lines: 9 })) },
    {
      ask: ["Friday", "Saturday", "Sunday", "Some other day"].map((label) => ({ label, lines: 9 })),
    },
    {
      ask: [
        { label: "People to write to", lines: 3 },
        { label: "To buy", lines: 3 },
        { label: "Looking forward to", lines: 3 },
      ],
    },
  ],
};

export const paper: Spec = {
  title: "Squared, dotted and lined paper",
  blocks: [{ ruled: "grid" }, "page", { ruled: "dots" }, "page", { ruled: "lines" }],
};
