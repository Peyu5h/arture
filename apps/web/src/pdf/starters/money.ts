import type { Block, Spec } from "@arture/pdf/write";

const sides = (from: string, to: string): Block[] => [
  {
    ask: [
      { label: from, lines: 3 },
      { label: to, lines: 3 },
    ],
  },
];
const LINES: Block = {
  table: ["What", "How many", "Each", "Together"],
  widths: [3.2, 0.9, 1, 1.1],
  rows: 8,
};
const sums = (...all: string[]): Block => ({ ask: all });

export const invoice: Spec = {
  title: "Invoice",
  blocks: [
    { title: "Invoice" },
    ...sides("From: name, address, tax number", "To: name and address"),
    { ask: ["Invoice number", "Date", "Work done in", "Pay by"] },
    { gap: 4 },
    LINES,
    sums("Before tax", "Tax", "To pay"),
    { part: "How to pay" },
    {
      ask: [
        { label: "Account", w: 2 },
        { label: "Write this with the payment", w: 1.2 },
      ],
    },
    { ask: [{ label: "Anything else", lines: 2 }] },
    {
      text: "Thank you. If something is not right, tell us before the date above and we will sort it out.",
    },
  ],
};

export const quote: Spec = {
  title: "Quote",
  blocks: [
    { title: "Quote", under: "What the work will cost, before anybody begins." },
    ...sides("From: name and address", "For: name and address"),
    { ask: ["Number", "Date", "Holds until"] },
    { ask: [{ label: "What it is about", lines: 2 }] },
    LINES,
    sums("Before tax", "Tax", "All together"),
    { part: "Good to know" },
    {
      tick: [
        "Material is included",
        "Travel is included",
        "Cleaning up is included",
        "A part is paid before we begin",
      ],
      cols: 2,
    },
    { ask: ["We can begin on", "It takes about", "Guarantee"] },
    {
      text: "To say yes, sign here and send this page back. Extra work is agreed in writing first.",
    },
    { sign: ["Name and signature", "Date"] },
  ],
};

export const receipt: Spec = {
  title: "Receipt",
  size: [595.28, 419.53],
  blocks: [
    { title: "Receipt" },
    { ask: ["Number", "Date", { label: "Paid", options: ["In cash", "By card", "By transfer"] }] },
    { ask: [{ label: "From", w: 2 }, "Amount"] },
    { ask: [{ label: "Amount in words", w: 1 }] },
    { ask: [{ label: "For", w: 2 }, "Tax in it"] },
    { sign: ["Received by", "Place"] },
  ],
};

export const order: Spec = {
  title: "Order form",
  blocks: [
    {
      title: "Order form",
      under: "Send it back filled in. You get a yes with a date within two working days.",
    },
    { part: "Who orders" },
    { ask: ["Name", "Email", "Phone"] },
    {
      ask: [
        { label: "Send it to", lines: 3 },
        { label: "Send the invoice to, if not the same", lines: 3 },
      ],
    },
    { part: "What" },
    {
      table: ["Number", "Item", "Size or colour", "How many", "Each"],
      widths: [1, 2.6, 1.3, 0.9, 0.9],
      rows: 10,
    },
    { ask: ["Sum", "Needed by", { label: "Delivery", options: ["Send it", "We pick it up"] }] },
    { ask: [{ label: "A note", lines: 2 }] },
    { sign: ["Signature", "Date"] },
  ],
};

export const expenses: Spec = {
  title: "Expense claim",
  blocks: [
    {
      title: "Expense claim",
      under: "One line for each receipt. Keep the receipts, or add them as pages to this file.",
    },
    { ask: ["Name", "Team", "From", "Until"] },
    { ask: [{ label: "What it was for", w: 1 }] },
    {
      table: ["Date", "What", "Kind", "Receipt", "Amount"],
      widths: [1, 2.6, 1.2, 0.8, 1],
      rows: 12,
    },
    { ask: ["All together", "Had before", "To get back"] },
    { ask: [{ label: "Account it goes to", w: 1 }] },
    { text: "I paid all of this myself and for work, and have not asked for it anywhere else." },
    { sign: ["Asked by, date", "Agreed by, date"] },
  ],
};
