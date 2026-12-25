import type { JSONContent } from "@tiptap/core";

type Inline = string | JSONContent;
const words = (t: Inline[]) =>
  t.map((x) => (typeof x === "string" ? { type: "text", text: x } : x));
const b = (text: string): JSONContent => ({ type: "text", text, marks: [{ type: "bold" }] });
const p = (...t: Inline[]): JSONContent => ({ type: "paragraph", content: words(t) });
const h = (level: number, text: string): JSONContent => ({
  type: "heading",
  attrs: { level },
  content: words([text]),
});
const list =
  (type: string, item: string) =>
  (...t: string[]): JSONContent => ({
    type,
    content: t.map((x) => ({ type: item, content: [p(x)] })),
  });
const ul = list("bulletList", "listItem");
const ol = list("orderedList", "listItem");
const todo = list("taskList", "taskItem");
const callout = (tone: string, ...content: JSONContent[]): JSONContent => ({
  type: "callout",
  attrs: { tone },
  content,
});
const row = (type: string, cells: string[]) => ({
  type: "tableRow",
  content: cells.map((c) => ({ type, content: [p(c)] })),
});
const table = (head: string[], ...rows: string[][]): JSONContent => ({
  type: "table",
  content: [row("tableHeader", head), ...rows.map((r) => row("tableCell", r))],
});

export type StartId = "meeting" | "brief" | "letter" | "proposal" | "resume";

// made up on purpose: a filled page shows what goes where better than empty headings do
export const STARTS: Record<StartId, { title: string; blocks: JSONContent[] }> = {
  meeting: {
    title: "Weekly planning notes",
    blocks: [
      p(b("When "), "Tuesday, 10:00, 30 minutes"),
      p(b("Who "), "Maya, Tomas, Ines, Karl"),
      callout("note", p("Goal: agree on what ships this month and who carries it.")),
      h(2, "Topics"),
      ol(
        "Where the new sign-up page stands",
        "What people asked support about last week",
        "Dates for the spring update",
      ),
      h(2, "Notes"),
      ul(
        "The sign-up page is ready to test. Two texts still need a second look.",
        "Most questions were about changing a plan. A short guide would answer half of them.",
        "The spring update keeps its date if the search work is done by the 14th.",
      ),
      h(2, "Decisions"),
      p("We test the sign-up page with ten people before it goes to everyone."),
      h(2, "Next steps"),
      todo(
        "Ines: finish the two texts by Thursday",
        "Tomas: invite ten people to the test",
        "Maya: draft the guide on changing a plan",
      ),
    ],
  },
  brief: {
    title: "Project brief: a calmer booking page",
    blocks: [
      p(
        "Booking a visit takes nine steps today and one in three people give up on the way. This project brings it down to three.",
      ),
      h(2, "Why now"),
      p(
        "The busiest season starts in ten weeks. Every person who gives up calls the front desk instead, and the desk is already full.",
      ),
      h(2, "What good looks like"),
      ul(
        "A visit is booked in under a minute on a phone",
        "Fewer than one in ten people give up",
        "Calls about bookings drop by half",
      ),
      h(2, "In and out"),
      table(
        ["In this project", "Later"],
        ["Choosing a day and a time", "Paying in advance"],
        ["Changing or cancelling a visit", "Bookings for groups"],
        ["Reminders by email", "Reminders by text message"],
      ),
      h(2, "Plan"),
      table(
        ["Week", "What", "Who"],
        ["1 to 2", "Talk to eight people who gave up", "Ines"],
        ["3 to 5", "Design and test the three steps", "Karl"],
        ["6 to 9", "Build it and try it with one location", "Tomas"],
        ["10", "Open it to everyone", "Maya"],
      ),
      callout(
        "warning",
        p("Risk: the calendar of the second location is still kept by hand. It has to move first."),
      ),
      h(2, "Open questions"),
      todo("Who answers when a reminder bounces?", "Do we keep the old page for a month?"),
    ],
  },
  letter: {
    title: "Letter to a supplier",
    blocks: [
      p(b("Mira Holt")),
      p("Holt Paper Goods, 12 Orchard Lane"),
      p("3 March"),
      p("Dear Mr Lind,"),
      p(
        "Thank you for the sample boxes you sent last week. The heavier board is exactly what we were looking for, and the print came out clean on both sides.",
      ),
      p(
        "We would like to order 400 of them, in the same size and colour, to arrive before the first of April. Could you tell me whether that date works, and what the order would cost with delivery?",
      ),
      p(
        "If a smaller first batch is easier for you, 200 now and 200 in May would suit us as well.",
      ),
      p("Kind regards,"),
      p("Mira Holt"),
    ],
  },
  proposal: {
    title: "Proposal: a new sign for the reading room",
    blocks: [
      p(
        "The reading room is easy to miss from the street. We propose one lit sign over the door and a small one at the corner, so that people who look for it find it the first time.",
      ),
      h(2, "What you get"),
      ul(
        "Two signs, designed to match the front of the building",
        "Drawings for the permit, and the permit itself",
        "Fitting, wiring and a check after three months",
      ),
      h(2, "Dates"),
      table(
        ["When", "What"],
        ["Week 1", "Measuring and two designs to choose from"],
        ["Weeks 2 to 4", "Permit"],
        ["Weeks 5 and 6", "Making and fitting"],
      ),
      h(2, "Price"),
      table(
        ["Item", "Price"],
        ["Design and drawings", "600"],
        ["Two signs", "1,450"],
        ["Fitting and wiring", "480"],
        ["Total", "2,530"],
      ),
      callout(
        "note",
        p("The price holds for 30 days. Half is due at the start, half when it hangs."),
      ),
      h(2, "Next step"),
      p("Reply with a yes and a day that suits you for measuring."),
    ],
  },
  resume: {
    title: "Nora Velden",
    blocks: [
      p(b("Product designer"), " · Port Alder · 555 0142 · free to start in March"),
      p(
        "I design tools for people who are busy with something else: ward staff, shop owners, teachers. Nine years, four of them leading a small team.",
      ),
      h(2, "Work"),
      h(3, "Lead designer, Tidewater Clinics"),
      p("2021 to now"),
      ul(
        "Took booking a visit from nine steps to three; calls to the desk fell by half",
        "Built the shared set of parts that five teams work with today",
      ),
      h(3, "Designer, Fold and Post"),
      p("2017 to 2021"),
      ul(
        "Designed the first online shop, from drawing to launch in four months",
        "Ran a test with customers every second week",
      ),
      h(2, "Skills"),
      p("Interface design, research with people, prototypes, writing for screens"),
      h(2, "Education"),
      p("Graphic design, Harbour School of Art, 2017"),
    ],
  },
};
