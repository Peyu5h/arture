import { runVideoTool } from "@arture/ai-client/video";
import { type Clip, captionsOf, endOf, isVisual } from "@arture/video";
import { z } from "zod";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";
import type { Session } from "../session";
import { hostOf, listen, soon } from "./host";
import { look, moments, momentsOf, sheetOf } from "./look";

const Words = z.looseObject({ font: z.string().optional(), text: z.string().optional() });
const Ops = z.object({
  ops: z.array(
    Words.extend({
      op: z.string(),
      id: z.string().optional(),
      as: z.string().optional(),
      props: Words.optional(),
    }),
  ),
});

// letters are measured the moment they are placed, so their fonts have to be there first
async function lettering(input: unknown) {
  const words = Ops.safeParse(input).data?.ops.flatMap((o) => [o, o.props ?? {}]) ?? [];
  const fonts = words.flatMap((w) => w.font ?? []);
  const texts = words.flatMap((w) => w.text ?? []);
  if (texts.length || fonts.length)
    await soon(Promise.all([...fonts.map(ensureFont), ensureScripts(texts)]), 6000);
}

const CAPTIONS = new Set(["caption_style", "edit_caption", "replace_in_captions"]);
const PLAIN = new Set(["volume", "in", "speed", "fadeIn", "fadeOut"]);
// the frames that show what an edit did to words and pictures; none for a cut or a fade.
// had are the clips there were before it
function shows({ tl }: Session, input: unknown, had: ReadonlySet<string>) {
  const ops = Ops.safeParse(input).data?.ops ?? [];
  if (ops.some((o) => o.op === "resize" || o.op === "project")) return moments(tl);
  const redone = new Set(
    ops.flatMap((o) =>
      o.op === "update" && Object.keys({ ...o.props }).some((k) => !PLAIN.has(k)) ? o.id : [],
    ),
  );
  const captions = ops.filter((o) => CAPTIONS.has(o.op)).map((o) => o.id);
  if (captions.length) {
    // a look they share is judged by the first few
    const all = captionsOf(tl);
    const own = all.filter((c) => captions.includes(c.id));
    return momentsOf((own.length ? own : all).slice(0, 3));
  }
  const added = ops.some((o) => o.op === "add");
  const clips = [...tl.store.allClips()].filter(isVisual);
  return momentsOf(
    clips.filter((c) => redone.has(c.id) || (added && !had.has(c.id) && c.type !== "video")),
  );
}

// where a clip can be judged: words that arrive have to be there first
const there = (c: Clip) => c.start + (c.type === "text" && c.enter ? c.enter.dur : 0);
// brings the first thing that changed under the playhead, unless somebody is watching
function show({ tl, player }: Session, changed: readonly string[]) {
  const pictures = changed
    .flatMap((id) => tl.store.clip(id) ?? [])
    .filter((c) => c.type !== "audio");
  // words are what people look for first
  const words = pictures.filter((c) => c.type === "text");
  const those = (words.length ? words : pictures).sort((a, b) => a.start - b.start);
  const seen = (c: Clip) => player.frame >= there(c) && player.frame < endOf(c);
  if (player.getState().playing || !those[0] || those.some(seen)) return;
  player.seek(there(those[0]));
}

// runs a tool of the agent on the open video. known is what was wrong before the request
export async function perform(
  session: Session,
  name: string,
  input: unknown,
  known: ReadonlySet<string>,
) {
  if (name === "look") return look(session, input, known);
  if (name === "edit_timeline") await lettering(input);
  if (name === "find_silences") {
    const { id } = z.object({ id: z.string().optional() }).safeParse(input).data ?? {};
    await listen(session, 90_000, id);
  }
  if (name === "read_timeline") await listen(session, 5000);
  const had = new Set([...session.tl.store.allClips()].map((c) => c.id));
  const out = runVideoTool(session.tl, name, input, hostOf(session), known);
  if (!("changed" in out) || !out.changed) return out;
  show(session, out.changed);
  const at = shows(session, input, had);
  if (!at.length) return out;
  const { unread, ...sheet } = await sheetOf(session, at);
  return { ...out, issues: [...out.issues, ...unread], ...sheet };
}
