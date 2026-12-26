import { type Cut, isVisual } from "@arture/video";
import {
  cutOf,
  lengthIn,
  partsOf,
  settled,
  TITLE_GROUPS,
  TITLES,
  type Title,
  writeTitle,
} from "@arture/video/library";
import { clipSize, compose } from "@arture/video/media";
import { useMemo } from "react";
import { ensureFont } from "@/lib/font-catalogue";
import { addText, type Drop } from "../add-media";
import { measure } from "../measure";
import type { Session } from "../session";
import { typeIn } from "../type-in";
import { put } from "./put";
import { Shelf } from "./shelf";
import { type Paint, TILE, Tile } from "./tile";

const PLAIN = [
  { name: "title", size: 0.13, weight: 700, y: 0, text: "Your title" },
  { name: "subtitle", size: 0.052, weight: 500, y: 0.38, text: "What is being said" },
];

export function TextPanel({ session }: { session: Session }) {
  const plain = (p: (typeof PLAIN)[number]) => {
    const { w, h } = session.tl.store.project;
    addText(session, {
      text: p.text,
      weight: p.weight,
      size: Math.round(p.size * Math.min(w, h)),
      y: Math.round(p.y * h),
    });
  };
  return (
    <Shelf
      what="titles"
      items={TITLES}
      groups={TITLE_GROUPS}
      empty="Try what it is for: a name, a list, a sale."
      top={
        <div className="grid grid-cols-2 gap-2">
          {PLAIN.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => plain(p)}
              className="h-8 rounded-sm border border-border-strong bg-surface-raised text-xs transition-colors duration-(--duration-fast) hover:border-border-control hover:bg-surface-raised-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 active:bg-surface-active"
              style={{ fontWeight: p.weight }}
            >
              Add {p.name}
            </button>
          ))}
        </div>
      }
    >
      {(title) => <TitleTile title={title} session={session} />}
    </Shelf>
  );
}

function TitleTile({ title, session }: { title: Title; session: Session }) {
  const { cut, paint } = useMemo(() => preview(title), [title]);
  const { fps } = session.tl.store.project;
  const add = (to: Partial<Drop> = {}) => {
    const start = to.start ?? session.player.frame;
    put(
      session,
      `Add ${title.name.toLowerCase()}`,
      writeTitle(session.tl, title, { start, at: to.at }),
      start + settled(partsOf(title, session.tl.store.project)),
    );
  };
  return (
    <Tile
      name={title.name}
      about={title.about}
      paint={paint}
      seconds={title.seconds}
      rest={0.5}
      load={() => Promise.all(typeIn(cut).map((t) => ensureFont(t.font)))}
      thing={() => ({ kind: "visual", dur: lengthIn(title, fps), drop: add })}
      onAdd={() => add()}
    />
  );
}

const FRAME = { w: 1200, h: Math.round((1200 * TILE.h) / TILE.w), fps: 30 };

// the title as it moves, near enough to fill a tile
function preview(title: Title): { cut: Cut; paint: Paint } {
  const cut = cutOf(partsOf(title, FRAME), FRAME);
  const dur = lengthIn(title, FRAME.fps);
  let near: { x: number; y: number; k: number } | null = null;
  const look = () => {
    const boxes = cut.tracks
      .flatMap((t) => t.clips)
      .filter(isVisual)
      .map((c) => {
        const { w, h, dx, dy } = clipSize(measure(), c, cut.project);
        return [c.x + dx - w / 2, c.y + dy - h / 2, c.x + dx + w / 2, c.y + dy + h / 2] as const;
      });
    const [l, t] = [0, 1].map((i) => Math.min(...boxes.map((b) => b[i]!))) as [number, number];
    const [r, b] = [2, 3].map((i) => Math.max(...boxes.map((x) => x[i]!))) as [number, number];
    const k = Math.min(3, FRAME.w / (r - l) / 1.16, FRAME.h / (b - t) / 1.4);
    return title.whole ? { x: 0, y: 0, k: 1 } : { x: (l + r) / 2, y: (t + b) / 2, k };
  };
  const paint: Paint = (ctx, at) => {
    // measured again for a still, since the typefaces may have come by then
    if (!near || at === 0.5) near = look();
    const k = (near.k * TILE.w) / FRAME.w;
    const e = TILE.w / 2 - (near.x + FRAME.w / 2) * k;
    const f = TILE.h / 2 - (near.y + FRAME.h / 2) * k;
    ctx.setTransform(k, 0, 0, k, e, f);
    compose(ctx, cut, Math.min(dur - 1, Math.floor(at * dur)), () => null);
  };
  return { cut, paint };
}
