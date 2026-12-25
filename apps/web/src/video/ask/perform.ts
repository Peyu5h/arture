import { runVideoTool } from "@arture/ai-client/video";
import { type Clip, endOf, isVisual } from "@arture/video";
import { z } from "zod";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";
import type { Session } from "../session";
import { hostOf, listen, soon } from "./host";
import { look } from "./look";

const Words = z.object({ font: z.string().optional(), text: z.string().optional() });
const Ops = z.object({ ops: z.array(Words.extend({ props: Words.optional() })) });

// letters are measured the moment they are placed, so their fonts have to be there first
async function lettering(input: unknown) {
  const words = Ops.safeParse(input).data?.ops.flatMap((o) => [o, o.props ?? {}]) ?? [];
  const fonts = words.flatMap((w) => w.font ?? []);
  const texts = words.flatMap((w) => w.text ?? []);
  if (texts.length || fonts.length)
    await soon(Promise.all([...fonts.map(ensureFont), ensureScripts(texts)]), 6000);
}

// brings the first thing that changed under the playhead, unless somebody is watching
function show({ tl, player }: Session, changed: readonly string[]) {
  const clips = changed.flatMap((id) => tl.store.clip(id) ?? []);
  const seen = (c: Clip) => player.frame >= c.start && player.frame < endOf(c);
  const pictures = clips.filter(isVisual).sort((a, b) => a.start - b.start);
  if (player.getState().playing || !pictures[0] || pictures.some(seen)) return;
  player.seek(pictures[0].start);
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
  const out = runVideoTool(session.tl, name, input, hostOf(session), known);
  if ("changed" in out && out.changed) show(session, out.changed);
  return out;
}
