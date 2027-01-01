import type { Spec } from "@arture/pdf/write";

export const apply: Spec = {
  title: "Application",
  blocks: [
    { title: "Application", under: "Two pages. Short answers are fine, we read all of them." },
    { part: "You" },
    { ask: [{ label: "Name", w: 1.5 }, "What we should call you"] },
    { ask: ["Email", "Phone", "Town"] },
    { part: "What you apply for" },
    { ask: [{ label: "Job or place", w: 1.5 }, "Could begin on", "Hours a week"] },
    { ask: [{ label: "Why this, and why now", lines: 5 }] },
    { part: "What you did so far" },
    { table: ["From and until", "Where", "What you did there"], widths: [1, 1.4, 2.4], rows: 5 },
    { ask: [{ label: "Something you made or did that you are glad about", lines: 4 }] },
    "page",
    { part: "What you learned" },
    { table: ["Year", "School or course", "Finished with"], widths: [0.7, 2, 1.6], rows: 3 },
    {
      ask: [
        { label: "Languages and how well", lines: 2 },
        { label: "Licences and tools", lines: 2 },
      ],
    },
    { part: "People who know your work" },
    { ask: ["Name", "How they know you", "Email or phone"] },
    { ask: ["Another name", "How this one knows you", "Email or phone"] },
    { part: "Before you send it" },
    {
      tick: [
        "What I wrote is true.",
        "You may keep this for six months, and then delete it.",
        "You may ask the people above, after telling me.",
      ],
    },
    { ask: [{ label: "What we can do to make a visit easy for you", lines: 2 }] },
    { sign: ["Signature", "Date"] },
  ],
};

export const signup: Spec = {
  title: "Sign up",
  blocks: [
    {
      title: "Spring camp, 18 to 20 April",
      under: "Send this back by 1 April. Places go in the order they arrive.",
    },
    { part: "Who comes" },
    { ask: [{ label: "Name", w: 2 }, "Age", "Pronouns, if you like"] },
    { ask: ["Email", "Phone"] },
    { part: "What we should plan for" },
    {
      tick: [
        "I need a place to sleep",
        "I bring a tent",
        "I come by bicycle",
        "I can bring others by car",
        "I can help in the kitchen",
        "I can teach something",
      ],
      cols: 2,
    },
    {
      ask: [
        { label: "Food", options: ["Anything", "Vegetarian", "Vegan"] },
        { label: "Must not eat", w: 2 },
      ],
    },
    { ask: [{ label: "Anything else that makes it easier for you", lines: 3 }] },
    { part: "If something happens" },
    { ask: ["Who to call", "Phone", "This is my"] },
    { part: "Paying" },
    { one: "I pay", of: ["Full", "Half", "Later"] },
    { gap: 8 },
    { tick: ["I read the camp rules.", "You may take photos that show me."] },
    { sign: ["Signature, of a parent if under 18", "Date"] },
  ],
};

export const intake: Spec = {
  title: "Before we start",
  blocks: [
    {
      title: "Before we start",
      under:
        "Ten minutes now save us half an hour later. Leave out what you would rather tell us in person.",
    },
    { part: "You" },
    { ask: [{ label: "Name", w: 1.5 }, "Born on", "Who sent you to us"] },
    {
      ask: ["Email", "Phone", { label: "Best reached by", options: ["Email", "Phone", "Message"] }],
    },
    { part: "What brings you here" },
    { ask: [{ label: "In your own words", lines: 4 }] },
    { ask: ["Since when", "What you tried already"] },
    { ask: [{ label: "How would you know that it worked?", lines: 2 }] },
    { part: "What we should know" },
    { ask: [{ label: "Anything we should be careful with", lines: 2 }] },
    {
      tick: [
        "I have done this before",
        "I need an interpreter",
        "I need a room without stairs",
        "Somebody will come with me",
      ],
      cols: 2,
    },
    { part: "Your details stay here" },
    {
      text: "We keep this page to work with you and for nothing else. You can ask to see it, change it or have it deleted.",
    },
    { tick: ["I agree to that."] },
    { sign: ["Signature", "Date"] },
  ],
};

const FIVE = ["1", "2", "3", "4", "5"];
export const feedback: Spec = {
  title: "How was it?",
  blocks: [
    { title: "How was it?", under: "Two minutes. One means not at all, five means very much." },
    { ask: ["What you were at", "When"] },
    { gap: 6 },
    { one: "It was what I had hoped for", of: FIVE },
    { one: "I knew where to go and what comes next", of: FIVE },
    { one: "I felt welcome", of: FIVE },
    { one: "It was worth the time", of: FIVE },
    { one: "I would bring a friend", of: FIVE },
    { gap: 10 },
    { ask: [{ label: "The best part", lines: 4 }] },
    { ask: [{ label: "What we should do differently", lines: 4 }] },
    { ask: [{ label: "What was missing", lines: 3 }] },
    { part: "Only if you like" },
    { ask: ["Name", "Email"] },
    { tick: ["You may use my words, with my first name."] },
  ],
};

export const incident: Spec = {
  title: "Something happened",
  blocks: [
    {
      title: "Something happened",
      under:
        "Write it down the same day, by somebody who was there. What you saw, not what you think.",
    },
    { ask: ["Day", "Time", { label: "Place", w: 2 }] },
    { one: "Somebody was hurt", of: ["Yes", "No"] },
    { one: "Something was damaged", of: ["Yes", "No"] },
    { one: "It could have ended badly", of: ["Yes", "No"] },
    { part: "What happened" },
    { ask: [{ label: "In the order it happened", lines: 8 }] },
    { part: "Who was there" },
    {
      table: ["Name", "Was hurt, helped or saw it", "How to reach them"],
      widths: [1.3, 1.4, 1.5],
      rows: 4,
    },
    "page",
    { part: "What was done right away" },
    {
      tick: ["First aid", "A doctor was called", "The place was closed off", "Photos were taken"],
      cols: 2,
    },
    { ask: [{ label: "And then", lines: 3 }] },
    { part: "So that it does not happen again" },
    {
      ask: [
        { label: "What we change", w: 2, lines: 3 },
        { label: "Who, by when", lines: 3 },
      ],
    },
    { sign: ["Written by, date", "Read by, date"] },
  ],
};
