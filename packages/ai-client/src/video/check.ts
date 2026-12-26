import {
  type Clip,
  type ClipOf,
  type Cut,
  endOf,
  fadeAt,
  framesFrom,
  isVisual,
  lengthOf,
  sourceFrames,
  type Timeline,
  touching,
  valueAt,
} from "@arture/video";
import type { Host } from "./host";
import { heard, levelsOf, quiet } from "./sound";
import { secs } from "./units";

// key stays the same while the times around it move, so what was there before a request is known
export type Issue = { key: string; message: string };

type Words = ClipOf<"text">;
type Box = { x: number; y: number; w: number; h: number };

// what an editor would send back: words nobody can read, black, sound that stops dead
export function check(tl: Timeline, host: Host): Issue[] {
  const cut = tl.store.cut();
  return [...holes(cut), ...words(cut, host), ...ends(cut, host), ...joins(cut), ...flashes(cut)];
}

const name = (cut: Cut, c: Clip) =>
  `${c.id} "${(c.type === "text" ? c.text : "asset" in c ? (cut.assets[c.asset]?.name ?? "") : "").slice(0, 30)}"`;

// moments with nothing on screen
function holes(cut: Cut): Issue[] {
  const { fps } = cut.project;
  const s = (f: number) => secs(f, fps);
  const shown = cut.tracks
    .flatMap((t) => (t.kind === "visual" && !t.hidden ? t.clips : []))
    .sort((a, b) => a.start - b.start);
  if (!shown.length) return [];
  const out: Issue[] = [];
  let end = 0;
  for (const c of shown) {
    if (c.start > end)
      out.push({
        key: `hole ${c.id}`,
        message: `nothing on screen from ${s(end)} to ${s(c.start)} s; close the gap`,
      });
    end = Math.max(end, endOf(c));
  }
  const last = lengthOf(cut);
  if (last > end) {
    const late = cut.tracks.flatMap((t) => t.clips.filter((c) => endOf(c) > end));
    out.push({
      key: "hole at the end",
      message: `the picture ends at ${s(end)} s but the sound goes on to ${s(last)} s over black; trim ${late.map((c) => name(cut, c)).join(", ")} to ${s(end)} with a fadeOut`,
    });
  }
  return out;
}

function boxOf(c: Words, { w, h }: Cut["project"], host: Host, at: number): Box {
  const { w: bw, h: bh, dx, dy } = host.size(c);
  const k = valueAt(c, "scale", at);
  // turned words need the room of the box around them
  const a = (valueAt(c, "rotation", at) * Math.PI) / 180;
  const [cos, sin] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
  const offX = (dx * Math.cos(a) - dy * Math.sin(a)) * k;
  const offY = (dx * Math.sin(a) + dy * Math.cos(a)) * k;
  const [rw, rh] = [(bw * cos + bh * sin) * k, (bw * sin + bh * cos) * k];
  const x = w / 2 + valueAt(c, "x", at) + offX;
  const y = h / 2 + valueAt(c, "y", at) + offY;
  return { x: x - rw / 2, y: y - rh / 2, w: rw, h: rh };
}

// letters a second somebody can read, after a moment to notice them
const [PACE, NOTICE] = [17, 0.6];
function words(cut: Cut, host: Host): Issue[] {
  const { fps, w, h } = cut.project;
  const out: Issue[] = [];
  const all = cut.tracks.flatMap((t) =>
    t.hidden ? [] : t.clips.filter((c): c is Words => c.type === "text" && c.opacity > 0),
  );
  const boxes = all.map((c) => boxOf(c, cut.project, host, c.dur / 2));
  all.forEach((c, i) => {
    const b = boxes[i]!;
    const over = Math.max(-b.x, -b.y, b.x + b.w - w, b.y + b.h - h);
    if (over > Math.min(w, h) * 0.01)
      out.push({
        key: `off ${c.id}`,
        message: `text ${name(cut, c)} runs ${Math.round(over)} px off the frame: it is ${Math.round(b.w)}x${Math.round(b.h)} px in ${w}x${h}; use a smaller size or w, or move it`,
      });
    const need = NOTICE + c.text.trim().length / PACE;
    if (c.dur / fps < need * 0.8)
      out.push({
        key: `brief ${c.id}`,
        message: `text ${name(cut, c)} is up for ${secs(c.dur, fps)} s, too short to read; it needs about ${need.toFixed(1)} s`,
      });
    all.slice(i + 1).forEach((o, k) => {
      const p = boxes[i + 1 + k]!;
      const both = Math.min(endOf(c), endOf(o)) - Math.max(c.start, o.start);
      const x = Math.min(b.x + b.w, p.x + p.w) - Math.max(b.x, p.x);
      const y = Math.min(b.y + b.h, p.y + p.h) - Math.max(b.y, p.y);
      // lines set close touch a little; that is not one over the other
      if (both > 2 && x > 0 && y > Math.min(b.h, p.h) * 0.15)
        out.push({
          key: `over ${c.id} ${o.id}`,
          message: `text ${name(cut, c)} and ${name(cut, o)} lie over each other from ${secs(Math.max(c.start, o.start), fps)} s; move one or show them one after the other`,
        });
    });
  });
  return out;
}

// sound that is cut off while it is still loud
function ends(cut: Cut, host: Host): Issue[] {
  const { fps } = cut.project;
  return cut.tracks.flatMap((t) =>
    t.muted
      ? []
      : t.clips.flatMap((c, i): Issue[] => {
          const asset = "asset" in c ? cut.assets[c.asset] : undefined;
          if (c.type !== "audio" || !heard(c, asset) || !asset) return [];
          const next = t.clips[i + 1];
          if (next && next.start === endOf(c)) return [];
          const left = framesFrom(sourceFrames(asset, fps), c) - c.dur;
          const near = c.dur - Math.round(fps * 0.1);
          const loud = valueAt(c, "volume", near) * fadeAt(c, near);
          if (left < fps * 0.2 || loud < 0.35) return [];
          const l = levelsOf(c, fps, host);
          // it may stop in a pause
          if (l && quiet(l, 0.08).some(([, b]) => b >= l.length - 4)) return [];
          return [
            {
              key: `end ${c.id}`,
              message: `sound ${name(cut, c)} stops dead at ${secs(endOf(c), fps)} s; give it a fadeOut`,
            },
          ];
        }),
  );
}

function joins(cut: Cut): Issue[] {
  const { fps } = cut.project;
  return cut.tracks.flatMap((t) =>
    t.clips.flatMap((c, i): Issue[] => {
      if (!isVisual(c) || !c.transition) return [];
      const most = Math.min(c.dur, touching(t.clips, i)?.dur ?? c.dur);
      if (c.transition.dur <= most) return [];
      return [
        {
          key: `join ${c.id}`,
          message: `the transition into ${name(cut, c)} takes ${secs(c.transition.dur, fps)} s, longer than a clip beside it; at most ${secs(most, fps)} s, better half of that`,
        },
      ];
    }),
  );
}

// a leftover of a cut that is seen as a flicker
function flashes(cut: Cut): Issue[] {
  const { fps } = cut.project;
  return cut.tracks.flatMap((t) =>
    t.kind !== "visual" || t.hidden
      ? []
      : t.clips.flatMap((c): Issue[] =>
          c.dur / fps < 0.2
            ? [
                {
                  key: `flash ${c.id}`,
                  message: `${name(cut, c)} at ${secs(c.start, fps)} s lasts only ${secs(c.dur, fps)} s and flickers; delete it with ripple or make it longer`,
                },
              ]
            : [],
        ),
  );
}
