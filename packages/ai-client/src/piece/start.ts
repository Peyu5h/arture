import { factLines, type PieceBrief } from "./brief";

export type Sample = { id: string; name: string; words: string };

// told to the agent with a request that begins from a finished design
export function startPrompt(title: string, piece: PieceBrief | undefined, samples: Sample[]) {
  const { photo } = piece ?? {};
  return `The page already holds "${title}", a finished design from our own library, laid there a moment ago for this request. It is as good as we want the result to be, so build on it: keep its composition, ornaments, colours, faces and picture except where the request asks for something else. Do not clear it or draw it anew.
Its words are samples of other people. In one or two apply_ops batches make every one theirs:
- Write in the language they ask for, else the one they wrote in. Every face here has matching Latin letters too, so English keeps the font each layer has. For another Indian script take, for titles and names, then for the rest: Hindi and Marathi Amita, Tiro Devanagari Hindi; Gujarati Shrikhand, Rasa; Bengali Galada, Tiro Bangla; Tamil Arima, Tiro Tamil; Telugu Ramaraja, Tiro Telugu; Kannada Baloo Tamma 2, Tiro Kannada; Malayalam Baloo Chettan 2, Manjari; Punjabi Baloo Paaji 2, Tiro Gurmukhi; Urdu Noto Nastaliq Urdu for both.
- The title reads as the hosts would print it, "Wedding Invitation" or "Anaya Turns Six", never as a label of the request. Day, date, month and time are separate layers that read as one: fill each. The address goes in full, over two lines if it is long.
- A layer they gave nothing for is deleted, with the lines and dividers that belong to it, and what is left moves together. Something they gave that has no place yet gets a layer near its kind, in the same face and colour; the others close up for it, so that no words sit higher or lower than the samples reach.
- Longer words get a smaller size or a second line, much shorter ones a bigger size; keep the box centre and the gaps between lines. Keep words off the drawing.
- If the picture or drawing does not fit what they ask for, change it: find_photos and edit_photo cutout in its place, or add_element.${
    photo
      ? `\n- Their own photo is asset "photo:${photo.id}", ${photo.w} by ${photo.h}: put it where the picture is.`
      : ""
  }
Then look, mend what is wrong, and finish with one or two plain sentences. No show_plan, no load_skill.
The samples, by layer: ${samples.map((s) => `${s.id} ${s.name}: ${JSON.stringify(s.words)}`).join("; ")}${
    piece?.facts ? `\nWhat they gave: ${factLines(piece).join("; ")}` : ""
  }`;
}

const FACT =
  /\b(?:day|date|month|time|address|venue|place|phone|contact|name|shop|host|hosts|note|line|dj|rsvp)\b/i;
// a sample that is still there and says something only its owner could know
export const leftOver = ({ name, words }: Sample, now: string) =>
  now.trim() === words.trim() && (FACT.test(name) || /\p{Nd}/u.test(words));
