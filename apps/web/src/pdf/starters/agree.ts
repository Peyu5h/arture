import type { Block, Spec } from "@arture/pdf/write";

// said on every agreement: it is a beginning, not advice
const CARE: Block = {
  text: "An example to change as you need it, not legal advice. Let somebody who knows the law where you live read it first.",
  small: true,
};
const two = (a: string, b: string): Block[] => [
  { part: "Who agrees" },
  { ask: [a, b] },
  { ask: [`Address of the ${a.toLowerCase()}`, `Address of the ${b.toLowerCase()}`] },
];

export const contract: Spec = {
  title: "Agreement for work",
  blocks: [
    {
      title: "Agreement for work",
      under: "Between somebody who does the work and somebody who needs it.",
    },
    CARE,
    ...two("Client", "Maker"),
    { part: "The work" },
    { ask: [{ label: "What will be made or done", lines: 4 }] },
    { ask: ["Begins on", "Ready by", { label: "Rounds of changes included", w: 1.4 }] },
    { part: "The money" },
    { ask: ["Fee", "Paid at the start", "Paid at the end", "Tax"] },
    "page",
    { part: "What both sides agree to" },
    {
      clauses: [
        [
          "Changes",
          "What is not written above is extra. The maker says what it costs before doing it, and begins once the client has said yes in writing.",
        ],
        [
          "Paying",
          "Invoices are paid within 14 days. If a payment is late by more than 14 days, the maker may stop until it has arrived.",
        ],
        [
          "Who owns it",
          "Once everything is paid, the work belongs to the client. The maker may show it as an example, unless the client asks for it to stay private.",
        ],
        [
          "Keeping quiet",
          "What either side learns about the other and is not public stays between them, also after the work is done.",
        ],
        [
          "Stopping early",
          "Either side may end this with 14 days of notice in writing. Work that is done until then is paid.",
        ],
        [
          "When something goes wrong",
          "The maker puts right what does not do what was agreed, at no cost, if told within 30 days. Nobody has to pay for more than the fee above.",
        ],
      ],
    },
    { sign: ["Client, date and place", "Maker, date and place"] },
  ],
};

export const nda: Spec = {
  title: "Keeping it between us",
  blocks: [
    {
      title: "Keeping it between us",
      under: "For two sides who want to talk openly before they decide anything.",
    },
    CARE,
    ...two("First side", "Second side"),
    { ask: [{ label: "What we will talk about", lines: 2 }] },
    { ask: ["Talks begin on", "We keep quiet for, in years"] },
    { part: "What we promise each other" },
    {
      clauses: [
        [
          "What is private",
          "Everything one side shows or tells the other about its plans, numbers, customers, designs and methods, unless it says that it is not private.",
        ],
        [
          "What is not",
          "What was public already, what the other side knew before, and what it learns from somebody who may tell it.",
        ],
        [
          "What we do with it",
          "We use it only to decide whether to work together. We show it only to people who need it for that, and who promise the same.",
        ],
        [
          "When the law asks",
          "If a court or an authority demands it, we may hand it over, and tell the other side first where that is allowed.",
        ],
        [
          "Afterwards",
          "If either side asks, the other gives back or deletes what it was given within 14 days.",
        ],
        [
          "Nothing more",
          "This is no promise to work together, and nobody gets a right to the ideas of the other.",
        ],
      ],
    },
    { sign: ["First side, date and place", "Second side, date and place"] },
  ],
};

export const home: Spec = {
  title: "Renting a room or flat",
  blocks: [
    { title: "Renting a room or flat", under: "Between the landlord and whoever moves in." },
    CARE,
    ...two("Landlord", "Tenant"),
    { part: "The home" },
    { ask: [{ label: "Address and floor", w: 2 }, "Rooms", "Size"] },
    {
      tick: [
        "Kitchen, to share",
        "Bathroom, to share",
        "Cellar or store",
        "Garden or balcony",
        "Place for a bicycle",
        "Place for a car",
      ],
      cols: 3,
    },
    { part: "Time and money" },
    { ask: ["From", "Until, or open", "Rent a month", "Other costs a month"] },
    { ask: ["Deposit", "Paid by, each month", { label: "Into the account of", w: 2 }] },
    "page",
    { part: "How we live with it" },
    {
      clauses: [
        [
          "Keys",
          "The tenant gets the keys on the first day, and gives all of them back on the last.",
        ],
        [
          "Repairs",
          "The landlord keeps the home in order. The tenant says at once when something breaks, and pays for what they broke.",
        ],
        [
          "Visits",
          "The landlord comes in only when a time was agreed, or when there is a danger such as fire or water.",
        ],
        [
          "Changes",
          "Walls may be painted. Anything that cannot be undone needs a yes in writing first.",
        ],
        [
          "Moving out",
          "Each side gives three months of notice in writing. The deposit is paid back within two months, less what is still owed.",
        ],
      ],
    },
    { ask: [{ label: "House rules: quiet hours, pets, smoking, bins", lines: 3 }] },
    { sign: ["Landlord, date and place", "Tenant, date and place"] },
  ],
};

export const loan: Spec = {
  title: "Money lent",
  blocks: [
    { title: "Money lent", under: "So that it stays easy between us." },
    CARE,
    { part: "Who" },
    { ask: ["Lends", "Borrows"] },
    { part: "How much, and back by when" },
    { ask: ["Amount", "In words", "Given on"] },
    { one: "Interest", of: ["None", "Some"] },
    {
      ask: [
        "If some, how much a year",
        { label: "Paid back", options: ["All at once", "Each month", "Each week"] },
        "All of it by",
      ],
    },
    { table: ["Date", "Paid", "Still owed", "Signed"], widths: [1, 1, 1, 1.4], rows: 7 },
    { part: "If it gets difficult" },
    {
      text: "Whoever borrows says so before a payment is late, not after. We then agree on new dates and write them down here. If all of it is paid back, both keep a copy with the last line signed.",
    },
    { ask: [{ label: "New dates, if there are any", lines: 2 }] },
    { sign: ["Lends, date", "Borrows, date"] },
  ],
};

export const release: Spec = {
  title: "May we use this photo?",
  blocks: [
    { title: "May we use this photo?", under: "For pictures and film with people in them." },
    CARE,
    { ask: [{ label: "Who takes the pictures", w: 1.4 }, "Where", "On"] },
    { part: "You may use pictures of me" },
    {
      tick: [
        "on your website",
        "on social media",
        "in print: leaflets, posters, reports",
        "in the news",
        "to teach others",
        "only after asking me again",
      ],
      cols: 2,
    },
    { part: "With my name" },
    { one: "My name may stand beside the picture", of: ["Yes", "First", "No"] },
    { gap: 8 },
    {
      text: "I am not paid for this. I can change my mind at any time by writing to you. You then stop using the pictures, and take down those you can still take down. What is printed already stays as it is.",
    },
    { part: "Me" },
    { ask: ["Name", "Email or phone"] },
    {
      ask: [
        { label: "If this is about a child: name and age of the child", w: 1.4 },
        "I am the child's",
      ],
    },
    { sign: ["Signature, of a parent for a child", "Date and place"] },
  ],
};
