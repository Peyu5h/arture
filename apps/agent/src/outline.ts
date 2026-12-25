import { MAX_SLIDES, Outline } from "@arture/ai-client/deck";
import { KINDS } from "@arture/ai-client/deck-kinds";
import { z } from "zod";

// a request may be a whole article: the outline is drawn from it
const Brief = z.string().min(1).max(40_000);

export const OutlineRequest = z.object({
  brief: Brief,
  count: z.number().int().min(1).max(MAX_SLIDES).optional(),
  // an outline there is already, and what the client wants done to it
  now: Outline.optional(),
  change: z.string().max(4000).optional(),
});

const kinds = Object.entries(KINDS)
  .map(([id, k]) => `- ${id}: ${k.when}. Ways: ${Object.keys(k.layouts).join(", ")}.`)
  .join("\n");

export function outlinePrompt({ count, now, change }: z.infer<typeof OutlineRequest>) {
  const n = count ?? now?.slides.length;
  const one = count === 1 && now?.slides[0];
  return `You write the outline of a talk that somebody has to stand up and give. Slides are drawn from it afterwards, so everything the audience will read is decided here.

STORY. Find the one thing the audience should think or do at the end, and put the slides in the order in which each makes the next one necessary. Begin with a picture or a tension, never with an agenda or an introduction; then what is at stake, the turn, the proof, what it takes, what happens now. One idea a slide. No fact and no thought twice.

WORDS. Content, never commentary: nothing about the talk or the slide itself (no "overview", "introduction", "this slide", "in summary", "key takeaways", "why it matters", "thank you", "questions").
title: a full thought of 3 to 9 words with a verb, one that can be said aloud and disagreed with. "Rent eats half of a cook's pay", not "Market overview", not "Challenges". The cover's title is the name of the deck: 1 to 5 words that make somebody look up. The closing's says what to do.
message: what the slide proves, in one plain sentence that adds to the title and does not repeat it. Empty where the title is enough.
facts: only what must be read on the slide, in its final wording and order, 2 to 5 of them where the kind needs them, none for a cover, statement or picture. A timeline has "1893: First public line", a process its steps, a comparison "Before: 40 minutes by bus" and "After: 12 minutes by tram", a table one row each with | between the cells and its head first.
Sentence case. Short everyday words. Never unlock, empower, elevate, seamless, journey, landscape, game changer, reimagine, "not just X but Y", or a title cut in two by a colon.

FACTS. From the brief first, exactly as it says them. If the subject is general knowledge, use what an encyclopedia would confirm. A surprising fact beats a safe one, but a date, count, name or place only if you would bet on every part of it: when one part is unsure, leave that part out, and when a figure is unsure, build the slide on something else. About the client's own company, product, people, customers, prices or results, use only what the brief says. Where the story cannot do without a number only they know, put a plausible round one and set sample to true, so it is marked on the slide. Never invent a quote, a person, a customer or a source.
If the brief is a long text, it is the source: take the story, the figures and the names from it, and leave out what does not serve the story.

KINDS. Give each slide the kind its content asks for, and the way that suits it best:
${kinds}
First is a cover, last a closing. Neighbours are of different kinds. A deck of 6 or more has at least one number or chart, one picture and one slide that shows rather than tells (process, comparison, timeline), and at most one slide in four is points or table.
chart: 3 to 12 values that are real, or sample. columns or a line for time, bars for a ranking, donut for up to 5 parts of a whole. Same unit throughout.
picture: what makes the point without words: one concrete thing from the subject's world, seen in an unexpected size, cut, angle or state, or doing something. "A single cook's glove, as tall as the slide, one finger burnt through", "the last bus from behind, already half out of the slide", "a loaf cut open, half of it missing". A different thing on every slide. The subject itself is seen large on the cover, a seal for a deck about seals, and the closing answers it. Never a symbol (light bulb, puzzle, handshake, arrow, map pin), never people talking, never a screen. Where type or the chart is the picture, say what is done to it.
photo: for the ways horizon, scene, full, window and cutout, and wherever a real thing sells it better: the concrete scene as a stock library would name it ("baker shaping dough early light"), never a concept ("teamwork"), never a place by its name. It shows the thing in picture. The cover has one whenever a striking photo of the subject can exist, and a cutout of a real thing beats a drawing of it. About half of the slides have none and their picture is drawn.
notes: what the speaker says while it stands there, as spoken: the story behind it, not the words on it.

${
  one
    ? `This is one slide from the middle of the talk, neither its cover nor its closing. Give back an outline with this slide alone: still a ${one.kind}, its title its own conclusion and not the name of the deck. The client asks for other words: say title, message and facts anew, so that the difference is heard at once. Figures and picture stay as they are unless they were asked about.`
    : n
      ? `Exactly ${n} slide${n === 1 ? "" : "s"}, cover and closing included.`
      : `8 to 10 slides, cover and closing included; never more than ${MAX_SLIDES}.`
} Write in the language of the brief.${
    now
      ? `\n\nTHE OUTLINE NOW: ${JSON.stringify(now)}\nThe client says: ${change || "Go over it once more."}\nGive back the whole outline with that done${count ? "" : ", with more or fewer slides only if they ask for it"}.${one ? "" : " What they did not mention stays word for word."}`
      : ""
  }`;
}

export const LookRequest = z.object({
  brief: Brief,
  // titles of the slides, when they are known
  slides: z.array(z.string().max(200)).max(MAX_SLIDES).default([]),
  // names and ideas the person has seen already
  seen: z.array(z.string().max(400)).max(30),
});

export function lookPrompt({ slides, seen }: z.infer<typeof LookRequest>) {
  return `You are the art director of a design studio. A client needs a deck of slides, 1920 by 1080, drawn by several designers at the same time. Decide how it looks, once, so that it could have come from one hand and belongs to this subject alone.

First think about the subject: what it is made of, where it happens, which light, tools, materials, papers, signs, maps and instruments belong to it. A deck about deep water is dark and has a depth gauge down its side; one about a bakery is the colour of crust and flour; one about a railway borrows its line maps and enamel signs. Pass over the look every tool gives such a deck.

idea: one picture that runs through all slides.
device: one real thing from that world that comes back on every slide and does something as the talk goes on: a diver's gauge whose pointer sinks, a thread that is being sewn, a tide that rises up the right edge, a candle that burns down, a zip that opens, a cut paper edge. Anybody must be able to say what it is. A plain line that gets longer is a progress bar, and no deck wants one. Designers draw it from your words alone, with rectangles, ellipses and paths, so say its parts, its size and place in pixels, its colour roles and how it changes a little with every slide, from the first to the last. It stands straight on the slide without a frame, strip or panel behind it, takes one edge or one corner, at most 160px deep, stays out of the words, has no words or figures of its own and is not decoration such as dots, waves, stars, corner marks or a grid. Give the box it fills as left, top, width and height: all of it lies between 60 and 1860 across and 60 and 1020 down, or it clearly runs off one edge.
colours: five with strong differences. ground owns most slides. second is a ground as well, as far from the first as day from night or as one ink from another. accent is seen from the last row against both, support is the quiet partner in charts and drawings. Think of inks, enamel, cloth, soil, glazes. Cream, beige or sand as ground, orange, rust or terracotta as accent, navy with teal, violet, neon on black and grey on white are what every machine picks: avoid them unless the subject itself is that colour. Take the colour from the thing you thought of, at full strength: cobalt enamel, signal yellow, billiard green, oxblood, sulphur, rose, ice, petrol, chalk on slate. A ground may be a strong colour itself.
display and text: a display face with a character that belongs to the trade and still reads in a title of eight words; a text face that is plain beside it. Archivo, Space Grotesk and Inter are what every machine picks: look further down the list, to the face a sign painter, printer or engineer of that trade would have used. One family for both is fine when it has weights.
photos: how all photos look, so that strangers' pictures sit together.
margin, titleSize, number: the grid every slide keeps. Large type and few words want 100 or more.
name: how the client would point at it, in sentence case, 1 to 3 words: Depth gauge, Enamel signs, Flour and crust.
Write in the language of the brief.${slides.length ? `\n\nTHE SLIDES:\n${slides.map((s, i) => `${i + 1}. ${s}`).join("\n")}` : ""}${
    seen.length
      ? `\n\nThe client has seen these and wants another. Repeat none of their ideas, devices, colours or typefaces:\n${seen.map((s) => `- ${s}`).join("\n")}`
      : ""
  }`;
}
