import { Direction } from "@arture/ai-client/approaches";
import { SKILLS } from "@arture/ai-client/skills";
import { ReadDocResult, SYSTEM, withDesign } from "@arture/ai-client/tools";
import type { UIMessage } from "ai";
import { z } from "zod";

const Page = z.object({ w: z.number(), h: z.number() });

// what three designers should set out to make, before any of them starts
export const DirectionsRequest = z.object({
  brief: z.string().min(1).max(4000),
  page: Page,
  // names and ideas the person has seen already
  seen: z.array(z.string().max(300)).max(30),
});

export function directorPrompt({ page, seen }: z.infer<typeof DirectionsRequest>) {
  return `You are the art director of a design studio. Three of your designers will answer the client's brief at the same time and the client picks one. Decide what each of them makes.

First think about the piece itself: who has to stop for it, what they should feel, and what the best studios in that field put on the wall. A perfume is sold by restraint and desire, a charity run by energy and a reason to join, a bakery by appetite, a conference by one sharp thought. Every direction must be right for this client; none is there for variety's sake.

Then find three answers the client would truly hesitate between, each winning for another reason. They differ in all of these:
- the idea: three different pictures, not one picture three times. Start from the words of the brief (what does the title show, literally or secretly?) and pass over the first idea everybody has, unless you can turn it into something unexpected.
- what carries it (hero), at least two kinds among the three.
  photo: a real thing, dish, place or person sells it. At least one of the three unless the brief rules photos out.
  type: a word, letter or number of the brief becomes the picture through size, crop, stacking, turning, repeating, outlining or crossing. Set type is solid and heavy, not a thin outline; it cannot be bent, sheared, sliced or melted.
  drawn: an illustrated scene that fills the page with a front, a middle and a distance, lit from one side, its subject known at a glance and seen from its best side. The designers draw with paths, ellipses and gradients: landscapes, buildings, food, plants, weather, vehicles and objects come out well; faces, hands, animals and lone abstract shapes do not.
- the composition. A photo fills the whole page with the title locked into its quiet part or crossing the subject, or its subject is cut out and stands huge on a flat ground; never a picture with a caption band under it. Elsewhere the title may be cropped by the page, run up the side, stand at the foot, cross the middle or sit tiny in a vast field. Words never run through other words. No two pages hold the title in the same place, and at most one in the top left.
- the colours: three grounds of clearly different hue and lightness, one of them light, one deep or saturated, strong contrast between ground and ink. The colour everybody expects of the subject owns one page at most. Think of inks a printer mixes: tomato, oxblood, mustard, bottle green, cobalt, sky, coral, rose, bone, black. Indigo, violet, dusty teal and neon lime are what every machine picks: avoid them.
- the temper and the typeface: say one loud, one warm, one quiet, whatever suits. Three faces of three different kinds; monospace only for technical subjects.

name: how the client would point at it, in sentence case, without "the": Cut fig, Paper river, Giant 50. No title words, no poetry. Use only what the brief says: no invented slogans, dates, people or places. Write for a designer: concrete things, sizes, crops.

w and h: the page is ${page.w} by ${page.h}. ${
    page.w === page.h
      ? "An empty square is only the default, so give it the shape the piece has in the world: poster 1080 by 1350, story 1080 by 1920, cover or banner 1920 by 1080, menu, flyer or invite 1240 by 1754. Keep it for a square post."
      : "Keep it."
  }
Write in the language of the brief.${
    seen.length
      ? `\nThe client has seen these and wants others. Repeat none of their ideas, compositions or colours:\n${seen.map((s) => `- ${s}`).join("\n")}`
      : ""
  }`;
}

// one step of one designer; its page and tools live in the browser, which sends the whole
// conversation each time, so nothing is kept here
export const DraftRequest = z.object({
  direction: Direction,
  doc: ReadDocResult,
  messages: z
    .array(
      z.custom<UIMessage>(
        (m) =>
          z.looseObject({ role: z.string(), parts: z.array(z.unknown()) }).safeParse(m).success,
      ),
    )
    .min(1)
    .max(4),
});
export type DraftRequest = z.infer<typeof DraftRequest>;

const HERO = {
  type: "The words alone carry it: no photo and no illustration beside them. No word runs through another.",
  photo:
    "One real photo carries it, run to every edge or with its subject cut out and huge, never as a picture above a band of text; if a cut-out fails, run it to every edge. Search for",
  drawn: "Your own drawing carries it, made of paths, ellipses and gradients. No photo.",
};

export function draftPrompt({ direction: d, doc }: DraftRequest) {
  const [ground, ink, accent] = d.colours;
  const photo = d.hero === "photo";
  return withDesign(
    `${SYSTEM}

You are one of three designers answering this brief at the same time; the client picks one. Make exactly one finished design that fills this page. The guide for it is below, so no load_skill unless it is a video thumbnail, and no show_plan. Never ask questions and never mention the other two.

${SKILLS.poster.body}

YOUR DIRECTION. The art director gave each of you a different one, so keep to it and take it as far as it goes; the craft is yours.
${d.name}: ${d.idea}
${HERO[d.hero]}${photo ? ` ${d.photo || "what it is about"}; again in other words if none is right.` : ""}
Composition: ${d.layout}
Title in ${d.face}.${
      ground
        ? ` The page already has its shape and its ground, ${ground}; ink ${ink}, accent ${accent}. Shades of these are fine, other hues are not${photo ? " beyond what the photo brings" : ""}.`
        : ""
    }`,
    doc,
  );
}
