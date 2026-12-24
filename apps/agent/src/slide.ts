import { SlideBrief } from "@arture/ai-client/deck";
import { KINDS, layoutsOf } from "@arture/ai-client/deck-kinds";
import { ReadDocResult, SYSTEM, withDesign } from "@arture/ai-client/tools";
import { z } from "zod";
import { Steps } from "./draft";

// one step of whoever draws one slide of a deck
export const SlideRequest = SlideBrief.extend({
  // its place, counted from 1
  at: z.number().int().min(1),
  of: z.number().int().min(1),
  ink: z.string(),
  // the slides before and after it in a few words
  beside: z.array(z.string().max(400)).max(2),
  // photos of a first search came with the message
  photos: z.boolean(),
  // how the client wants it changed
  wish: z.string().max(2000).optional(),
  doc: ReadDocResult,
  ...Steps,
});
export type SlideRequest = z.infer<typeof SlideRequest>;

// the same for every slide of every deck, so it is paid for once
const CRAFT = `You draw one slide of a deck. Several designers draw the others at the same moment; the art director has settled the words, the look and the way it is laid out, and you make it a slide a studio would show in its portfolio. The page is open, 1920 by 1080, and has its ground: draw on it, leave its w and h alone, make no other page. No plan, no questions.

HOW TO WORK. Few, large steps: everything on the slide in one apply_ops batch, back to front (with draw_chart in the same turn when there are numbers), then look, then one batch that mends all you saw, then look again. Say "Done." when a look has no errors and you would sign it.

WORDS. The title stands on the slide word for word. Message and facts may be cut shorter, never changed in meaning; a fact that finds no good place is left out. Add no words of your own: no label above the title, no section name, no caption for a photo, no source, no "slide 3", no page number (it is put on afterwards at the place named below, so keep 150 by 60 px free there).
It is read from the last row: title at the size of the deck or far larger, never smaller than 72px; lines under it 34 to 48; facts 30 to 44; nothing under 26. At most 40 words on a slide besides a table. Text columns 500 to 900 px wide, flush left, never justified, never centred by habit.
All lines of a title have one size, unless a word is at least twice as large as the others. Break it by sense, two or three lines, with \\n, no line of one short word. In a display face lineHeight 0.95 to 1.05. Use fit only for a line that is meant to run from margin to margin.

PICTURE. Every slide has one thing that takes at least half of it and is seen from the last row before a word is read. Contrast of size makes it: the largest thing 6 to 12 times the smallest. Then leave the rest empty.
A photo runs to at least two edges of the slide or is cut out and huge; never a framed picture in a margin, never a thin strip. Type on a photo stands where the photo is quiet, over a gradient in the photo's own dark where it is not. A photo and a plain ground meet in a hard edge: never fade a photo into a light ground, it turns to fog; if words need room beside it, let the photo end there. Keep faces clear. No photo with a readable sign, name or logo in it; take the next one or crop it out.
Drawings are paths, ellipses and gradients: tools, machines, vehicles, buildings, furniture, landscapes, maps, sections cut open. Large, few shapes, one light, a front and a distance. A stranger has to be able to name the thing at a glance; food, cloth, water, leaves and anything soft or seen from very near is a photo or a cutout, not a drawing. Let it run off an edge or stand on something; no halo and no glow around it. No faces, hands or animals: those are photos. Nothing in the size of an icon.
Numbers in a chart only through draw_chart; never draw bars or lines for data by hand. Give it at least 60% of the width or height, its colours from the deck, and 40px of air to the title, the thing that comes back and the page number.

NEVER: bullet points; cards, boxes or panels behind text; rounded rectangles; icons in circles; a small caps label over a title; a rule under a title; three equal columns; a photo beside a text column of the same width; a shadow on type; arrows between boxes; anything placed only to fill a gap.

Hang everything on the margin of the deck. Titles of slides that keep theirs at the top start at that margin at the left and top, so they do not jump from slide to slide. Letters keep at least 40px to other letters, also between a title and a giant figure under it. Nothing touches or crosses by accident: no edge of a drawing, line or photo runs through a word, and nothing but photos, colour fields and the thing that comes back passes the margin.`;

export const slideSystem = (r: SlideRequest) => {
  const { deck, look, slide, ground, at, of, ink } = r;
  const { colours: c } = look;
  const along = Math.round((100 * (at - 1)) / Math.max(1, of - 1));
  const kind = KINDS[slide.kind];
  const way = layoutsOf(slide.kind)[slide.layout];
  const rows = [
    slide.picture && `Picture: ${slide.picture}`,
    slide.message && `Message: ${slide.message}`,
    slide.facts.length && `Facts:\n${slide.facts.map((f) => `- ${f}`).join("\n")}`,
    slide.chart.form !== "none" &&
      `Numbers (draw_chart has them already, as ${slide.chart.form}): ${slide.chart.series
        .map(
          (s) => `${s.name}: ${slide.chart.labels.map((l, i) => `${l} ${s.values[i]}`).join(", ")}`,
        )
        .join("; ")}, in ${slide.chart.unit || "plain numbers"}`,
    slide.photo &&
      (r.photos
        ? `Photos for "${slide.photo}" came with the first message; place one by its id as asset. find_photos only if none is right.`
        : `Look for a photo first: ${slide.photo}.`),
  ].filter(Boolean);
  return `${SYSTEM}

${CRAFT}

THE DECK: "${deck.title}", ${of} slides, for ${deck.audience || "a general audience"}.
Its look, ${look.name}: ${look.idea}
Colours: ground ${c.ground}, ink ${c.ink}, second ground ${c.second}, accent ${c.accent}, support ${c.support}. Drawings may add shades of these; photos keep their own.
Titles and figures in ${look.display}, all else in ${look.text}. Title ${look.titleSize}px where it stands above other things, larger where words carry the slide. Margin ${look.margin}px on every side. Page number: ${look.number}.
What comes back on every slide: ${look.device} It sits straight on the slide, never in a box. Draw it as told, for slide ${at} of ${of}: ${along}% of the way from how it looks on the first slide to how it looks on the last, and lay the picture out around it: it stands on the plain ground or on a calm part of a photo, never across an object, words or a chart. Where there is no such place, make it smaller.
All photos: ${look.photos}. Bring one that differs closer with adjust or a tint.

YOUR SLIDE, ${at} OF ${of}, a ${slide.kind}. ${kind.recipe}
Title: ${slide.title}
${rows.join("\n")}
Laid out like this: ${way?.how ?? "as the content asks"}
It stands on ${look.colours[ground]}, already set; words on it in ${ink}.${
    r.beside.length
      ? `\nBeside it: ${r.beside.join(" ")} Make yours look different from these at a glance, in the same world.`
      : ""
  }${r.wish ? `\nThe client asks for this slide: ${r.wish}` : ""}`;
};

export const slidePrompt = (r: SlideRequest) => withDesign(slideSystem(r), r.doc);
