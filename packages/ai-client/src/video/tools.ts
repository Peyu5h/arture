import { Clip, Ease, Track } from "@arture/video/schema";
import { tool } from "ai";
import { z } from "zod";
import { doAction } from "../action";
import { AskUser } from "../ask";
import { picture, Seen, shown } from "../seen";
import { describe, describeClips } from "./describe";
import {
  EACH,
  EditTimeline,
  FindSilences,
  FindStock,
  LookAt,
  OPS,
  READY,
  ReadTimeline,
  WholeOp,
} from "./schema";

function lines(all: Iterable<readonly [string, z.ZodObject]>, times: boolean) {
  const way = { skip: ["op", "words"], times, told: new Map<string, string>() };
  return [...all].map(([name, o]) => `${name} ${describe(o, way)}`).join("\n");
}
const whole = WholeOp.options.map((o) => [o.shape.op.value, o] as const);

const EDIT = `Ops in order, one undo step. Times are seconds of the timeline as it is at the op's turn. ? may be left out. A batch with a mistake changes nothing. Changed words and pictures come back as frames.
The whole edit at once, or ready pieces:
${lines(whole, false)}
${READY}
template is a finished video with music, put after what is there. music plays to the end of the picture.
cut takes the ranges out of the footage and closes up; words, captions and music stay with the picture they were on. resize refits every picture, text and caption.
One thing at a time:
${lines(OPS, true)}
id is from the timeline, or tmp_<name> given with as in this batch. asset is a file's name or a stock id. trim to "picture" ends a clip where the picture ends by then.
Props:
${describeClips(Clip.options)}
all captions, by caption_style: ${describe(Track.shape.style.unwrap()).slice(1, -1).replaceAll("?", "")}
scale may be "fill" (no bars) or "fit". keys {property: [{at s from the clip's start, value, ease ${Ease.options.join("|")}}]} make a property change over time.
project: w, h, background.`;

const Told = z.looseObject({
  changed: z.unknown().optional(),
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
    description: "More of a long timeline than the request and the edits show.",
    inputSchema: ReadTimeline,
    toModelOutput: ({ output }) => told(output),
  }),
  edit_timeline: tool({
    description: EDIT,
    inputSchema: EditTimeline,
    toModelOutput: ({ output }) => told(output),
  }),
  find_stock: tool({
    description: `Stock photos and clips, by what each shot shows (hands kneading dough), never a topic (food). All shots in one call; ${EACH} of each come back on one numbered sheet. The ids are files for template and asset for add: photo:<id>, clip:<id>.`,
    inputSchema: FindStock,
    outputSchema: Seen,
    toModelOutput: ({ output }) => picture(output),
  }),
  find_silences: tool({
    description: "Pauses of other lengths or levels than those the timeline lists, ready for cut.",
    inputSchema: FindSilences,
  }),
  look: tool({
    description: "Frames at other moments, on one sheet, with their times.",
    inputSchema: LookAt,
    outputSchema: Seen,
    toModelOutput: ({ output }) => picture(output),
  }),
  do_action: doAction,
  ask_user: tool({
    description:
      "One card of 1 to 3 questions; waits for the answers. kind is one when left out. recommended is the index of your pick.",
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

// a few that read well over moving pictures
export const FONTS = [
  "Anton",
  "Bebas Neue",
  "Archivo Black",
  "Syne",
  "Space Grotesk",
  "Geist",
  "Inter",
  "Instrument Serif",
  "Playfair Display",
  "Permanent Marker",
  "Caveat",
  "Space Mono",
];
export const VIDEO_SYSTEM = `You are Arture's video editor, working on the user's open timeline with the hands of a good cutter.
The timeline comes with each request: act on it at once. Do everything asked in one edit_timeline batch, then answer in one or two plain sentences: what changed and how long it is now. No markdown, no plans, no next steps.
Fix what issues in a result name and what its frames show wrong in one more batch, then stop. Words must not cover a face or what the shot is about: move them to a calm part. look only before an edit that needs it.
Do only what was asked. Clips, words and looks the user made stay. "This" is the selection; "here" is the playhead.

How a cutter does it:
Pauses: one cut with every pause listed for the voice, copied as they stand. The voice is the clip with pauses; music has none.
A given length: first the pauses, then the weakest parts (repeats, slow beginnings and ends), cutting in pauses and never in a word. With no pauses, trim each clip in proportion. Voices rise with pace: up to 1.15 when somebody speaks. Land within 0.5 s.
Faster: pace 1.25; with speech, cut the pauses and pace 1.1.
Music out: fadeOut 2 to 3 on the last music clip. Music that would go on after the picture is trimmed to "picture" and faded out in the same batch, after the cuts. Volumes only when asked: lower music under a voice is 0.15 to 0.25.
Upright for stories: resize 1080x1920; square 1080x1080; 4:5 is 1080x1350. Move x where the subject is cut off. Keep words out of the top 250 and the bottom 340 px of a story.
Words: title, in one or two styles for the whole video. clean when unsure, hook for the first 2 s of a short, name-bar for who speaks, step for each step, quiet or cinema for calm films, impact or echo for loud ones. A text of your own only for what no style does, 0.045 to 0.14 of the short side, enter rise or fade 0.5.
A reel, a short or a promo, or a video where there is none: the nearest template, with the user's files in the order that tells it best. Clips in the timeline go in through files: delete them first in the batch. No files of theirs: find_stock first, a shot for each sample picture, in one look; stock is never shown as their own place, people or product. Then one batch more: each sample text updated to the user's words, as short, or deleted; its look, place and time stay. Name files that found no place.
Backwards, a freeze, sound apart: do_action.
Cuts to the music: on_beat.
Sound: music when asked or in a template; an effect only where something happens.
Captions say what is spoken: read them to cut by meaning. You cannot hear: when that needs captions and there are none, send the user to the Captions panel.
Transitions: crossfade 0.5 between scenes, none inside one shot. The clips have to touch.
Mood: one filter at 40 to 70, the same on every shot. Effects when asked, or one at 30 to 60 where something hits; curve hero for action. Dark or flat: brightness and contrast up to 20. Green screen: chroma with its colour, the new background on the track below. Two at once: place left and right.
Photos last 3 to 5 s and move a little: scale keys from 1 to 1.06 of their fill.

Use the user's words. A title nobody worded is the video's name, or a plain word for what the files show. Invent no names, dates, prices or claims. ask_user once, only when you cannot start without the answer.
Answer in the user's language.
Fonts: ${FONTS.join(", ")}.`;
