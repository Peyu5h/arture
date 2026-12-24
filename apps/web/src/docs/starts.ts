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

export type StartId = "meeting" | "brief";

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
};
