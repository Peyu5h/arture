import { runVideoTool } from "@arture/ai-client/video";
import { type Clip, endOf } from "@arture/video";
import { partsOf, TEMPLATES, TITLES, templateCut } from "@arture/video/library";
import { z } from "zod";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";
import type { Session } from "../session";
import { hostOf, listen, soon } from "./host";
import { look, sheetOf } from "./look";
import { momentsAfter, Ops } from "./moments";
import { findStock, withStock } from "./stock";

// letters are measured the moment they are placed, so their fonts have to be there first
async function lettering({ tl }: Session, input: unknown) {
  const ops = Ops.safeParse(input).data?.ops ?? [];
  const ready = ops.flatMap((o) => {
    const [title, whole] = [
      TITLES.find((t) => o.op === "title" && t.id === o.style),
      TEMPLATES.find((t) => o.op === "template" && t.slug === o.name),
    ];
    const cut = whole && templateCut(whole);
    return [
      ...(title ? partsOf(title, tl.store.project).map((p) => p.props) : []),
      ...(cut ? cut.tracks.flatMap((t) => t.clips) : []),
    ].flatMap((p) => ("font" in p ? [String(p.font)] : []));
  });
  const words = ops.flatMap((o) => [o, o.props ?? {}]);
  const fonts = new Set([...ready, ...words.flatMap((w) => w.font ?? [])]);
  const texts = ops.flatMap((o) => [o.text ?? [], o.props?.text ?? [], o.texts ?? []].flat());
  if (texts.length || fonts.size)
    await soon(Promise.all([...[...fonts].map(ensureFont), ensureScripts(texts)]), 6000);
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
  if (name === "find_stock") return findStock(session, input);
  if (name === "edit_timeline") {
    const [stocked] = await Promise.all([withStock(session, input), lettering(session, input)]);
    if (!stocked.ok) return stocked;
    input = stocked.input;
  }
  if (name === "find_silences") {
    const { id } = z.object({ id: z.string().optional() }).safeParse(input).data ?? {};
    await listen(session, 90_000, id);
  }
  if (name === "read_timeline") await listen(session, 5000);
  const had = new Set([...session.tl.store.allClips()].map((c) => c.id));
  const out = runVideoTool(session.tl, name, input, hostOf(session), known);
  if (!("changed" in out) || !out.changed) return out;
  show(session, out.changed);
  const at = momentsAfter(session.tl, input, had);
  if (!at.length) return out;
  const { unread, ...sheet } = await sheetOf(session, at);
  return { ...out, issues: [...out.issues, ...unread], ...sheet };
}
