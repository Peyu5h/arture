import { toast } from "@arture/ui";
import { type Clip, type ClipOf, type Footage, isFootage, type Place } from "@arture/video";
import { chosen, under } from "./actions";
import { ACCEPT, readFile } from "./add-media";
import type { Ctx } from "./commands";
import type { Session } from "./session";

export const footage = (c: Ctx): Footage[] => chosen(c).filter(isFootage);

export const putAt = (c: Ctx, place: Place) =>
  void c.session.apply(
    "Place",
    footage(c).map((x) => ({ op: "place", id: x.id, place })),
  );
export function flip(c: Ctx, side: "flipX" | "flipY") {
  c.session.apply(
    "Flip",
    footage(c).map((x) => ({ op: "update", id: x.id, props: { [side]: !x[side] } })),
  );
}
export function turnOver(c: Ctx) {
  c.session.apply(
    "Turn",
    footage(c).map((x) => ({ op: "turn", id: x.id, degrees: 90 })),
  );
}

export const freezable = (c: Ctx) =>
  under(c).find((x): x is ClipOf<"video"> => x.type === "video" && !x.still);
const HELD = 2;
export function freeze(c: Ctx) {
  const clip = freezable(c);
  if (!clip) return;
  const { session } = c;
  const dur = HELD * session.tl.store.project.fps;
  const at = session.player.frame;
  const r = session.apply("Freeze frame", [
    { op: "freeze", id: clip.id, at, dur, as: "tmp_still" },
  ]);
  if (r.ids.tmp_still) session.tl.select([r.ids.tmp_still]);
}

export type Taken = ClipOf<"video"> | ClipOf<"audio">;
const taken = (c: Clip): c is Taken => c.type === "video" || c.type === "audio";
export const reversible = (c: Ctx) =>
  chosen(c).filter((x): x is Taken => taken(x) && !("still" in x && x.still));
export const allBackward = (c: Ctx) => {
  const all = reversible(c);
  return all.length > 0 && all.every((x) => c.session.tl.store.asset(x.asset)?.backward);
};

export const withSound = (c: Ctx) =>
  chosen(c).filter(
    (x) => x.type === "video" && !x.still && c.session.tl.store.asset(x.asset)?.sound,
  );
export function detach(c: Ctx) {
  const r = c.session.apply(
    "Detach sound",
    withSound(c).map((x, i) => ({ op: "detach_sound", id: x.id, as: `tmp_${i}` })),
  );
  const made = Object.values(r.ids);
  if (made.length) c.session.tl.select(made);
}

export function replaceFile(c: Ctx) {
  const clip = chosen(c)[0];
  if (!clip) return;
  const input = Object.assign(document.createElement("input"), {
    type: "file",
    accept: clip.type === "audio" ? "audio/*,video/*,.m4a" : ACCEPT,
  });
  input.onchange = () => {
    const file = input.files?.[0];
    if (file) void replaceWith(c.session, clip.id, file);
  };
  input.click();
}
export async function replaceWith(session: Session, id: string, file: File) {
  const got = await readFile(session, file);
  if (!got) return;
  const r = session.apply("Replace", [...got.ops, { op: "replace", id, asset: got.asset.id }]);
  if (r.errors[0]) toast("That could not be replaced", { description: r.errors[0].message });
}

// all that is chosen, and nothing else, is one group already
export const together = (c: Ctx) => {
  const clips = chosen(c);
  return !!clips[0]?.group && clips.every((x) => x.group === clips[0]!.group);
};
export const regroup = (c: Ctx, op: "group" | "ungroup") =>
  void c.session.apply(op === "group" ? "Group" : "Ungroup", [
    { op, ids: [...c.session.tl.selected] },
  ]);

export const markerHere = ({ session: { tl, player } }: Ctx) =>
  tl.store.project.markers.find((m) => m.at === player.frame);
export function mark(c: Ctx) {
  const here = markerHere(c);
  c.session.apply(here ? "Remove marker" : "Marker", [
    { op: "marker", at: c.session.player.frame, name: here ? null : "" },
  ]);
}
