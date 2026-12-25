// the pieces that carry facts only the person knows, and what each of them has to say
export const PIECES = [
  "wedding",
  "birthday",
  "invite",
  "event",
  "shop",
  "menu",
  "card",
  "job",
  "resume",
  "certificate",
  "property",
  "product",
] as const;
export type PieceKind = (typeof PIECES)[number];

export const FIELDS = [
  "who",
  "what",
  "age",
  "shop",
  "role",
  "offer",
  "date",
  "time",
  "place",
  "price",
  "phone",
  "email",
  "contact",
  "items",
  "detail",
  "study",
] as const;
export type FieldId = (typeof FIELDS)[number];

export type Field = {
  id: FieldId;
  label: string;
  // how it is filled in; a line of text when left out
  input?: "date" | "time" | "tel" | "email" | "long";
  // half the width of the card, beside another short one
  half?: true;
  hint: string;
  // plainly a stand-in, about as long as the real thing
  sample: string;
};

const date: Field = {
  id: "date",
  label: "Date",
  input: "date",
  half: true,
  hint: "Pick a day",
  sample: "Saturday 00 Month",
};
const time: Field = {
  id: "time",
  label: "Time",
  input: "time",
  half: true,
  hint: "3 to 6 pm",
  sample: "0:00 pm",
};
const place: Field = {
  id: "place",
  label: "Venue and address",
  hint: "Venue, street and number",
  sample: "Venue Name, 00 Street Name",
};
const address: Field = { ...place, label: "Address", hint: "Street and number" };
const phone: Field = {
  id: "phone",
  label: "Phone",
  input: "tel",
  half: true,
  hint: "Number to call",
  sample: "000 000 0000",
};
const link: Field = {
  id: "contact",
  label: "Link",
  hint: "Website or handle",
  sample: "yourwebsite.com",
};
const email: Field = {
  id: "email",
  label: "Email",
  input: "email",
  half: true,
  hint: "you@work.com",
  sample: "you@yourwebsite.com",
};
const rsvp: Field = {
  id: "contact",
  label: "RSVP",
  hint: "Phone or link, and by when",
  sample: "000 000 0000",
};
const shop: Field = { id: "shop", label: "Name", hint: "As on the sign", sample: "Your Name Here" };

type Piece = {
  // how the card names it
  name: string;
  fields: Field[];
  // without one of each of these the piece says too little to be made
  need: FieldId[][];
};

export const PIECE: Record<PieceKind, Piece> = {
  wedding: {
    name: "wedding invitation",
    fields: [
      { id: "who", label: "Names", hint: "The two of you", sample: "Name & Name" },
      date,
      time,
      place,
      rsvp,
      { id: "detail", label: "Anything else", hint: "Dinner, dress code", sample: "" },
    ],
    need: [["who"], ["date"], ["place"]],
  },
  birthday: {
    name: "birthday invitation",
    fields: [
      { id: "who", label: "Whose birthday", half: true, hint: "Name", sample: "Name" },
      { id: "age", label: "Turning", half: true, hint: "Age", sample: "0" },
      date,
      time,
      place,
      rsvp,
    ],
    need: [["who"], ["date"], ["place"]],
  },
  invite: {
    name: "invitation",
    fields: [
      { id: "what", label: "Occasion", hint: "Garden party", sample: "Your Occasion" },
      { id: "who", label: "From", hint: "Who is inviting", sample: "Name & Name" },
      date,
      time,
      place,
      rsvp,
    ],
    need: [["what"], ["date"], ["place"]],
  },
  event: {
    name: "event",
    fields: [
      { id: "what", label: "Event", hint: "What it is called", sample: "Your Event" },
      date,
      time,
      place,
      { id: "price", label: "Entry", half: true, hint: "Free, or a price", sample: "$00" },
      { ...link, half: true, label: "Tickets" },
    ],
    need: [["what"], ["date"], ["place"]],
  },
  shop: {
    name: "shop poster",
    fields: [
      { ...shop, label: "Shop" },
      { id: "offer", label: "Offer", hint: "20% off everything", sample: "00% off" },
      { ...date, label: "Dates", hint: "Only if it ends", sample: "00 to 00 Month" },
      phone,
      address,
      link,
    ],
    need: [["shop"], ["place", "phone", "contact"]],
  },
  menu: {
    name: "menu",
    fields: [
      { ...shop, label: "Cafe or restaurant" },
      {
        id: "items",
        label: "Dishes and prices",
        input: "long",
        hint: "Flat white 4, toast 9",
        sample: "Dish one 0, dish two 0, dish three 0, dish four 0, drink one 0, drink two 0",
      },
      { ...time, label: "Open", hint: "8 to 5", sample: "0 am to 0 pm" },
      phone,
      address,
    ],
    need: [["items"]],
  },
  card: {
    name: "business card",
    fields: [
      { id: "who", label: "Name", half: true, hint: "Your name", sample: "Your Name" },
      { id: "role", label: "What you do", half: true, hint: "Florist", sample: "Your Job" },
      { ...shop, label: "Company", hint: "If there is one", sample: "Company Name" },
      phone,
      email,
      { ...link, label: "Website or address", hint: "Where to find you" },
    ],
    need: [
      ["who", "shop"],
      ["phone", "email", "contact"],
    ],
  },
  job: {
    name: "job post",
    fields: [
      { id: "role", label: "Role", half: true, hint: "Barista", sample: "Job Title" },
      { ...shop, half: true, label: "Company", hint: "Who is hiring", sample: "Company Name" },
      { id: "detail", label: "Hours and pay", hint: "Weekends, $18 an hour", sample: "$00" },
      address,
      {
        ...link,
        half: true,
        label: "Apply to",
        hint: "Email or link",
        sample: "jobs@yourwebsite.com",
      },
      { ...date, label: "Apply by" },
    ],
    need: [["role"], ["contact", "phone", "email", "place"]],
  },
  resume: {
    name: "resume",
    fields: [
      { id: "who", label: "Name", half: true, hint: "Your name", sample: "Your Name" },
      { id: "role", label: "Role", half: true, hint: "Designer", sample: "Your Job Title" },
      phone,
      email,
      {
        id: "detail",
        label: "Experience",
        input: "long",
        hint: "Role, company, years, one line each",
        sample: "Job title, Company, 0000 to 0000\nJob title, Company, 0000 to 0000",
      },
      {
        id: "study",
        label: "Education and skills",
        input: "long",
        hint: "Degree, school, what you are good at",
        sample: "Degree, School, 0000\nSkill one, skill two, skill three",
      },
    ],
    need: [["who"], ["detail"]],
  },
  certificate: {
    name: "certificate",
    fields: [
      { id: "who", label: "Awarded to", hint: "Full name", sample: "Recipient Name" },
      { id: "what", label: "For", hint: "What they did", sample: "What it is for" },
      { ...shop, label: "From", hint: "Who gives it", sample: "Organisation Name" },
      { ...date, sample: "00 Month 0000" },
      { id: "role", label: "Signed by", half: true, hint: "Name, title", sample: "Name, Title" },
    ],
    need: [["who"], ["what"], ["shop"]],
  },
  property: {
    name: "property ad",
    fields: [
      { id: "what", label: "Property", hint: "2 bed flat to rent", sample: "0 bed home" },
      { id: "price", label: "Price", half: true, hint: "Per month or total", sample: "$000,000" },
      phone,
      address,
      { id: "detail", label: "What is good about it", hint: "Garden, lift", sample: "Feature one" },
      link,
    ],
    need: [
      ["place", "price"],
      ["phone", "contact", "email"],
    ],
  },
  product: {
    name: "product ad",
    fields: [
      { id: "what", label: "Product", half: true, hint: "Its name", sample: "Product Name" },
      { ...shop, half: true, label: "Brand", hint: "Who makes it", sample: "Brand Name" },
      { id: "detail", label: "What is good about it", hint: "In a few words", sample: "" },
      { id: "price", label: "Price or offer", half: true, hint: "$45", sample: "$00" },
      { ...date, label: "Out on" },
      { ...link, label: "Where to get it" },
    ],
    need: [
      ["what", "shop"],
      ["price", "offer", "contact", "date", "place", "detail"],
    ],
  },
};
