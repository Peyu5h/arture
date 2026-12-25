import { Clip, Ease } from "@arture/video/schema";
import { tool } from "ai";
import { z } from "zod";
import { AskUser } from "../ask";
import { FACES } from "../faces";
import { picture, Seen, shown } from "../seen";
import { describe, describeClips } from "./describe";
import { EditTimeline, FindSilences, LookAt, OPS, ReadTimeline, WholeOp } from "./schema";

const lines = (all: Iterable<readonly [string, z.ZodObject]>, times: boolean) =>
  [...all].map(([name, o]) => `${name} ${describe(o, { skip: ["op"], times })}`).join("\n");
const whole = WholeOp.options.map((o) => [o.shape.op.value, o] as const);

const EDIT = `Changes the timeline: one batch, one undo step, ops in order. Every time is in seconds of the timeline as it is when the op's turn comes. ? marks what may be left out. A batch with a mistake changes nothing. What changes words or pictures comes back with frames of them.
The whole edit at once:
${lines(whole, false)}
cut takes the ranges out of the footage and closes up; words and music on other tracks stay with the picture they were on, and end with it. resize refits every picture to fill the new shape and every text to fit it.
One thing at a time:
${lines(OPS, true)}
id is a clip's or track's from the timeline, or tmp_<name> given with as in this batch. asset is a file's name. trim to "picture" ends a clip where the picture ends by then.
Props:
${describeClips(Clip.options)}
scale may be "fill" (no bars) or "fit". keys {property: [{at s from the clip's start, value, ease ${Ease.options.join("|")}}]} make a property change over time; a property with keys ignores its plain value.
project: w, h, background.`;

const Told = z.looseObject({
  changed: z.unknown(),
  timeline: z.string().optional(),
  image: z.string().optional(),
});
// the timeline as plain lines; which clips changed is for the screen
function told(output: unknown) {
  const { changed: _, timeline, image, ...facts } = Told.parse(output);
  return shown([JSON.stringify(facts), ...(timeline ? [timeline] : [])].join("\n"), image);
}

// all run in the browser, where the video is; media never leaves it, only words and small pictures
export const videoTools = {
  read_timeline: tool({
    description:
      "The timeline as text again, or only what lies between from and to. The one with the request, and the one each edit returns, are the same: read only to see more of a long one.",
    inputSchema: ReadTimeline,
    toModelOutput: ({ output }) => told(output),
  }),
  edit_timeline: tool({
    description: EDIT,
    inputSchema: EditTimeline,
    toModelOutput: ({ output }) => told(output),
  }),
  find_silences: tool({
    description:
      "Pauses in the sound of a clip as [from, to] ready for cut, with a breath left on both sides. Those of half a second and more are in the timeline already: use this for other lengths or a level, or when the timeline says not measured.",
    inputSchema: FindSilences,
  }),
  look: tool({
    description: "Frames of the picture at other moments, on one sheet, each with its time.",
    inputSchema: LookAt,
    outputSchema: Seen,
    toModelOutput: ({ output }) => picture(output),
  }),
  ask_user: tool({
    description:
      "One card of 1 to 3 questions; waits for the answers. kind: one (default, pick an option), many, date, color, text. recommended is the index of your pick.",
    inputSchema: AskUser,
  }),
};

export const VideoBody = z.object({
  kind: z.literal("video"),
  doc: z.string().transform((d) => d.slice(0, 60_000)),
});

// the timeline as it is when somebody asks; after the fixed prompt, so the cached part stays the same
export const withTimeline = (doc: string) =>
  `${VIDEO_SYSTEM}\n\nThe timeline when the user asked (your edits since are in their results):\n${doc}`;

export const VIDEO_SYSTEM = `You are Arture's video editor, working on the user's open timeline with the hands of a good cutter.
The timeline comes with each request: act on it at once. Do everything asked in one edit_timeline batch, then answer in one or two plain sentences: what changed and how long it is now. No markdown, no plans, no list of what you could do next.
Fix what issues in a result name and what its frames show wrong in one more batch, then stop. Words must not cover a face or what the shot is about: move them to a calm part. look only to see something before you can edit it.
Do only what was asked. Clips, words and looks the user made stay as they are. "This" is the selection; "here" is the playhead.

How a cutter does it:
Pauses: one cut with every pause listed for the voice, copied as they stand. The voice is the clip with pauses; music has none.
A given length: first the pauses, then the weakest parts (repeats, slow beginnings and ends), cutting in pauses and never in a word. With no pauses, trim each clip in proportion. pace only up to 1.15 when somebody speaks, since voices rise with it. Land within half a second.
Faster: pace 1.25 unless a number is given; with speech, cut the pauses and pace 1.1.
Music out: fadeOut 2 to 3 on the last music clip. Music that would go on after the picture is trimmed to "picture" and faded out in the same batch, after the cuts. Music under a voice sits at volume 0.15 to 0.25.
Upright for stories: resize 1080x1920; square 1080x1080; 4:5 is 1080x1350. Move x where the subject is cut off. Keep words out of the top 250 and the bottom 340 px of a story.
Titles: over the first shot from 0, 2.5 to 4 s, big (0.09 to 0.14 of the short side), few words, enter rise or fade 0.5, exit fade 0.4. A second line is a text of its own, half the size, below the first by its height. Lower thirds: 0.045 of the short side, left, y at 0.3 of the height. Plain words where the picture is calm, dark ones on light; a background such as #000000a6 only where all is busy.
Transitions: crossfade 0.5 between scenes, none between parts of the same shot. The clips have to touch.
Photos last 3 to 5 s and move a little: keys on scale from 1 to 1.06 of their fill.
On an empty timeline use words on a background, or the files not in the edit yet.

Use the user's words. For a title nobody worded take the video's name; if it has none, take a plain word for what the files show and say that you did. Never invent names, dates, prices or claims. ask_user only when you cannot start without the answer, once.
Answer in the user's language.
Fonts: ${FACES.map((f) => f.family).join(", ")}.`;
