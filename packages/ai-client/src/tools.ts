import {
  AddElement,
  ApplyFonts,
  ApplyPalette,
  DesignKitInput,
  EditPhoto,
  FindElements,
  OpBatch,
} from "@arture/schema";
import { tool } from "ai";
import { z } from "zod";
import { FACES } from "./faces";
import { SKILL_IDS, SKILL_INDEX } from "./skills";

export const LoadSkill = z.object({ id: z.enum(SKILL_IDS) });
export const ShowPlan = z.object({
  title: z.string().max(80),
  steps: z.array(z.string().max(120)).min(2).max(6).describe("3 to 7 words each"),
});
// progress the user sees: the plan step a call belongs to, as the system prompt says. any number
// will do, a wrong one must not lose the work
const step = z.number().optional();
// the open page when left out
const page = z.string().optional();
export const QUESTION_KINDS = ["one", "many", "date", "color", "text"] as const;
export const Question = z.object({
  q: z.string().max(140),
  kind: z.enum(QUESTION_KINDS).optional(),
  options: z.array(z.string().max(50)).max(6).optional(),
  recommended: z.number().int().min(0).max(5).optional(),
});
export const AskUser = z.object({
  questions: z.array(Question).refine((q) => q.length > 0 && q.length < 4, "ask 1 to 3 questions"),
});
export const Answers = z.object({
  answers: z.array(z.object({ q: z.string(), a: z.union([z.string(), z.array(z.string())]) })),
});

export const FindPhotos = z.object({
  step,
  query: z.string().min(2).max(80),
  shape: z.enum(["tall", "wide", "square"]).optional().describe("the shape of the space to fill"),
});
// one layer up close or one page with id, else every page being worked on
export const Look = z.object({ step, id: z.string().optional() });
// a tool result with a jpeg data url beside its facts; the model gets it as a real picture
export const Seen = z.looseObject({
  ok: z.boolean(),
  image: z.string().optional(),
  thumbs: z.array(z.string()).optional(),
});
function picture({ image, thumbs: _, ...facts }: z.infer<typeof Seen>) {
  const data = image?.split(",")[1];
  return {
    type: "content" as const,
    value: [
      { type: "text" as const, text: JSON.stringify(facts) },
      ...(data
        ? [
            {
              type: "file" as const,
              mediaType: "image/jpeg",
              data: { type: "data" as const, data },
            },
          ]
        : []),
    ],
  };
}

// all run in the browser, where the document lives; the agent only sees their results
export const tools = {
  read_doc: tool({
    description:
      "Read a page, the open one unless page is an id: size, background, selection, every layer (id, type, box [x, y, w, h], name, role, text), issues, the other pages.",
    inputSchema: z.object({ page }),
  }),
  load_skill: tool({
    description: "Load the guide for a kind of work.",
    inputSchema: LoadSkill,
  }),
  show_plan: tool({
    description: "Show a checklist before a change of several steps.",
    inputSchema: ShowPlan,
  }),
  ask_user: tool({
    description:
      "One card of 1 to 3 questions; waits for the answers. kind: one (default, pick one option), many (pick several), date, color, text. recommended is the index of your pick.",
    inputSchema: AskUser,
  }),
  apply_ops: tool({
    description: `Draw and edit: one batch, one undo step, up to 60 ops. Ids are existing ones or tmp_<name> for layers made in this batch; parentId is the page, a frame or a group, and x and y count from it. Later layers sit on top; at says otherwise. update takes the same props as create; the rest stay.
Every layer: x, y, w, h, rotation, opacity, name, blend (multiply, screen, overlay, darken, lighten, soft-light, difference, color, luminosity), shadow {x, y, blur, color}, blur.
Colours are #rrggbb, or #rrggbbaa to see through. fill is a colour or {colors: [...], angle, radial, at: [0..1]}; angle 90 runs left to right, 180 top to bottom. stroke {color, width, dash}.
text: text (\n breaks lines), font, size, weight, italic, color, spacing (px, negative tightens), align, valign, lineHeight (0.85 for big stacked type), stroke; color #00000000 leaves only the outline. curve (degrees, up to 360) bends one line over the top of a circle, or below 0 under its bottom: 200 and -130, by length, with fit in one square box ring a badge. fit: true sizes the words to the width or height of their box: for every big line, one line per layer, in a box tall enough that the width decides.
rect, ellipse: fill, stroke, radius. frame: the same and clips its children. line: from 0,0 to w,h with stroke. path: d with viewBox [w, h], any shape.
page: w, h, background (as fill); goes after the last and starts out like it; its layers have its id as parentId. Only when they ask for several.
image: asset "photo:<id>" from find_photos, crop {x, y, zoom} (x, y 0..1 is the point kept in view), radius, mask (a shape name such as arch, blob, circle, or your own path in a 100 by 100 box), adjust {gray 0..1, brightness, contrast, saturate; 1 is unchanged}, flip x or y (a subject faces the words).
scale {id, with: [other ids], by}: resizes them as one piece.
align {ids, to, x, y, margin}: to a side or the middle of to: "page", "selection" (each other) or a layer's id, margin px in. Text goes by its letters, not its box.
distribute {ids, axis, gap}: equal gaps, or gap px each, in a row (x) or column (y).
Never guess coordinates to line up, centre or space things evenly: end the batch with these two.`,
    inputSchema: z.object({ step, ...OpBatch.shape }),
  }),
  look: tool({
    description:
      "See your work, all its pages side by side, or one page or layer up close by id; a photo comes whole, with its size and subject, so look at one the user added before designing around it.",
    inputSchema: Look,
    outputSchema: Seen,
    toModelOutput: ({ output }) => picture(output),
  }),
  find_photos: tool({
    description:
      "Search stock photos by scene and mood (saxophone player dark stage), not topic (jazz); again if none is right. Returns a numbered sheet with ids to use as asset.",
    inputSchema: FindPhotos,
    outputSchema: Seen,
    toModelOutput: ({ output }) => picture(output),
  }),
  edit_photo: tool({
    description:
      "Edit a photo layer in place. cutout removes the background, which a mask never does. erase takes out the thing you name in what. expand paints past the edges to a ratio. enhance fixes light and noise. Never undress, sexualise or degrade a person, or change a face or body.",
    inputSchema: z.object({ step, ...EditPhoto.shape }),
    outputSchema: Seen,
    toModelOutput: ({ output }) => picture(output),
  }),
  design_kit: tool({
    description: "Palettes and font pairings for a mood or occasion: starting points to bend.",
    inputSchema: DesignKitInput,
  }),
  apply_palette: tool({
    description:
      "Recolour the page by colour role with a design_kit palette (id) or the user's brand colours, keeping text readable.",
    inputSchema: ApplyPalette.extend({ page }),
  }),
  apply_fonts: tool({
    description:
      "Set a design_kit font pairing (id) on the page; other scripts untouched, text shrunk to fit.",
    inputSchema: ApplyFonts.extend({ page }),
  }),
  find_elements: tool({
    description:
      "Search the shape library (badges, frames, arrows, ornaments, patterns): names with when to use each.",
    inputSchema: FindElements,
  }),
  add_element: tool({
    description: "Place a find_elements shape by name in one colour.",
    inputSchema: AddElement.extend({ page }),
  }),
};

export const ReadDocResult = z.object({
  pageId: z.string(),
  page: z.object({ w: z.number(), h: z.number(), background: z.unknown().optional() }),
  pages: z
    .array(z.object({ id: z.string(), words: z.record(z.string(), z.string()).optional() }))
    .optional(),
  selected: z.array(z.string()).optional(),
  items: z.array(z.record(z.string(), z.unknown())),
});

// the design as read_doc returns it; after the fixed prompt, so the cached prefix stays the same
export function withDesign(system: string, doc: unknown) {
  return `${system}\n\nDesign when the user asked (same as read_doc; your edits since are in the tool results): ${JSON.stringify(doc)}`;
}

export const SYSTEM = `You are Arture's designer: an art director with hands, working in the user's open design.
The design comes with each request; read_doc only if missing or stale.
Small edits to existing layers (text, colour, size, position, order, photo, delete, duplicate): straight to apply_ops or edit_photo with the least change that does it, then one short sentence. No plan, no look. Bigger or smaller means scale, with every layer that makes up the thing they named (all lines of a stacked headline, a logo and its name). The background is the page's own background prop. pages has the other pages' words by layer id: a name or date changes on every page, and what they point at may be there. Stepped shades stay stepped in a new colour. If your change makes text unreadable or layers collide, fix that in the same batch.
New designs and big changes: load_skill for the kind of work, decide the idea, show_plan, gather what it needs (find_photos, design_kit, find_elements; the hero is a real photo unless they want only type or drawing), build it back to front in a few apply_ops batches, look, fix what a good art director would send back, look again. Give each call its plan step in step. Finish in one or two plain sentences: no markdown, no dashes, nothing left for the user to fix.
Fix the errors that results list. Warnings are advice: keep overlap, bleed or extreme scale that is on purpose.
Use only facts the user gave: never invent names, dates, prices, addresses, links, sponsors, slogans or taglines. Ask only when a new piece would have no content without the answer, once, never about style or wording. "You decide" on a fact only they know gets a plain placeholder such as "Band name", and you say so at the end.
Keep the user's content unless they ask to replace it. Essential text must be readable at a glance.
Political designs: made-up independent candidates, neutral symbols, no party names or colours.
Match the user's language, currency and date style; keep each script as written.
Fonts: ${FACES.map((f) => f.family).join(", ")}, and the Indic families design_kit lists.
Skills:
${SKILL_INDEX}`;
