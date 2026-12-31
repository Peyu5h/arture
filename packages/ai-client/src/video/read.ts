import {
  type Asset,
  CaptionStyle,
  type Clip,
  captionText,
  endOf,
  type Ramp,
  type Timeline,
} from "@arture/video";
import { curveNamed } from "@arture/video/catalogue";
import { Clip as ClipSchema } from "@arture/video/schema";
import { z } from "zod";
import { DRAWING } from "./describe";
import type { Host } from "./host";
import { heard, levelsOf, outlineOf, pausesOf } from "./sound";
import { inSecondsDeep, secs } from "./units";
import { fillOf } from "./whole";

const MOST_CLIPS = 60;
// they are short and there are many; read alone they say what is spoken
const MOST_CAPTIONS = 120;
const MOST_PAUSES = 60;

// the plain value of every property, so only what somebody set is told
const plain = new Map(
  ClipSchema.options.map((o) => {
    const { properties = {} } = z.toJSONSchema(o, { io: "input", unrepresentable: "any" });
    const known = Object.entries(properties).map(([k, p]) => [
      k,
      (p as { default?: unknown }).default,
    ]);
    return [o.shape.type.value as string, Object.fromEntries(known) as Record<string, unknown>];
  }),
);
const STYLE = CaptionStyle.parse({}) as Record<string, unknown>;
const differs = (o: object, from: Record<string, unknown> = {}) =>
  Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== undefined && v !== from[k]));
const SAID = new Set<string>([
  ...["id", "type", "trackId", "start", "dur", "asset", "in", "words", "text", "name"],
  ...DRAWING,
]);

const short = (t: string) => JSON.stringify(t.length > 120 ? `${t.slice(0, 117)}...` : t);
export function wordsOf(c: Clip): string | null {
  if (c.type === "text") return c.text;
  if (c.type === "caption") return captionText(c);
  if (c.type === "shape") return c.name ?? c.shape;
  return null;
}

function line(c: Clip, asset: Asset | undefined, tl: Timeline, host: Host, withSound: boolean) {
  const { project } = tl.store;
  const { fps } = project;
  const s = (f: number) => secs(f, fps);
  const own = Object.entries(differs(c, plain.get(c.type))).filter(([k]) => !SAID.has(k));
  // a changing speed goes by the name it is asked for with
  const set = own.map(([k, v]) => (k === "ramp" ? ["curve", curveNamed(v as Ramp)] : [k, v]));
  const parts = [
    `${c.id} ${c.type} ${short(wordsOf(c) ?? asset?.name ?? "")} ${s(c.start)} to ${s(endOf(c))}`,
  ];
  if ("in" in c && asset) parts.push(`from ${s(c.in)} of ${secs(asset.seconds, 1)} s`);
  if (set.length) parts.push(JSON.stringify(inSecondsDeep(Object.fromEntries(set), fps)));
  if (c.type === "text") {
    const box = host.size(c);
    parts.push(`${Math.round(box.w * c.scale)}x${Math.round(box.h * c.scale)} px`);
  }
  if ((c.type === "video" || c.type === "image") && asset?.w && asset.h)
    if (!c.keys?.scale && c.scale > 0.95 && fillOf(asset, project) > c.scale * 1.03)
      parts.push("leaves bars");
  if (withSound && heard(c, asset)) {
    const l = levelsOf(c, fps, host);
    if (!l) parts.push("sound not measured yet");
    else {
      const { each, digits } = outlineOf(l, c.dur / fps);
      parts.push(`loudness per ${each} s ${digits}`);
      const all = pausesOf(c, fps, host) ?? [];
      if (all.length) {
        const more = all.length > MOST_PAUSES ? ` and ${all.length - MOST_PAUSES} more` : "";
        parts.push(`pauses ${JSON.stringify(all.slice(0, MOST_PAUSES))}${more}`);
      }
    }
  }
  return parts.join("; ");
}

type Range = { from?: number | undefined; to?: number | undefined };
// the edit as the model reads it: one line for each clip, all times in seconds
export function outline(
  tl: Timeline,
  host: Host,
  { from, to, sound = true }: Range & { sound?: boolean } = {},
) {
  const { store } = tl;
  const { w, h, fps, background } = store.project;
  const [a, b] = [(from ?? 0) * fps, (to ?? Number.POSITIVE_INFINITY) * fps];
  const out = [
    `${w}x${h}, ${fps} fps, ${secs(store.end, fps)} s long${background === "#000000" ? "" : `, background ${background}`}`,
  ];
  if (host.name) out[0] = `${short(host.name)}, ${out[0]}`;
  if (host.playhead !== undefined) out.push(`playhead at ${secs(host.playhead, fps)}`);
  if (tl.selected.length) out.push(`selected: ${tl.selected.join(", ")}`);
  out.push("tracks, back to front:");
  const used = new Set<string>();
  for (const t of store.tracks()) {
    const look = t.style ? `; ${JSON.stringify(differs(t.style, STYLE))}` : "";
    const flags = `${t.muted ? ", muted" : ""}${t.hidden ? ", hidden" : ""}${look}`;
    const clips = store.clips(t.id);
    out.push(`${t.id} (${t.kind}${flags})${clips.length ? "" : " empty"}`);
    let end = 0;
    let skipped = 0;
    let left = t.kind === "caption" ? MOST_CAPTIONS : MOST_CLIPS;
    for (const c of clips) {
      if ("asset" in c) used.add(c.asset);
      const gap = c.start - end;
      const before = end;
      end = endOf(c);
      if (c.start >= b || end <= a) continue;
      if (left-- <= 0) {
        skipped++;
        continue;
      }
      if (gap > 0 && t === store.tracks("visual")[0])
        out.push(`  gap ${secs(before, fps)} to ${secs(c.start, fps)}`);
      out.push(`  ${line(c, "asset" in c ? store.asset(c.asset) : undefined, tl, host, sound)}`);
    }
    if (skipped) out.push(`  ${skipped} more clips; read_timeline with from and to shows them`);
  }
  const files = store.assets().map((f) => {
    const size = f.w ? ` ${f.w}x${f.h}` : "";
    const long = f.kind === "image" ? "" : ` ${secs(f.seconds, 1)} s`;
    return `  ${short(f.name)} ${f.kind}${size}${long}${used.has(f.id) ? "" : ", not in the edit"}`;
  });
  if (files.length) out.push("files:", ...files.slice(0, 40));
  return out.join("\n");
}
