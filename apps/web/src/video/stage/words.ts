import type { ClipOf } from "@arture/video";
import { block } from "@arture/video/media";
import { measure } from "../measure";
import type { Session } from "../session";
import { changed, type Fit, type Spot, turned, valueNow } from "./geometry";
import { type Board, follow } from "./press";

type Words = ClipOf<"text">;

// words set to one side keep that side where it is while they get longer or shorter
export function pinned(session: Session, c: Words, props: Partial<Words>): Partial<Words> {
  if (c.align === "center" || props.align || c.keys?.x || c.keys?.y) return props;
  const by = block(measure(), { ...c, ...props }).width - block(measure(), c).width;
  const side = c.align === "left" ? 0.5 : -0.5;
  const to = turned(by * side * valueNow(session, c, "scale"), 0, valueNow(session, c, "rotation"));
  return { ...props, x: c.x + to.x, y: c.y + to.y };
}

// the letters as large as they are drawn, whatever the text was scaled to
export const sizeSeen = (session: Session, c: Words) =>
  Math.round(c.size * valueNow(session, c, "scale"));
export const sized = (session: Session, c: Words, to: number) => {
  const size = Math.max(4, Math.min(2000, to / valueNow(session, c, "scale")));
  return pinned(session, c, { size });
};

// pulls a side of a text to where its lines should wrap. centred words stay where they are, the
// others keep the far side in place
export function widen(
  e: { clientX: number; clientY: number },
  board: Board,
  clip: Words,
  s: Spot,
  side: 1 | -1,
) {
  const { session, fit } = board;
  const scale = valueNow(session, clip, "scale");
  const z = scale * fit.k;
  const { pad } = block(measure(), clip);
  const half = s.w / 2 / z - pad[0];
  const least = Math.max(16, clip.size / 2);
  follow(e, board, "Text width", (ev) => {
    const at = turned(ev.clientX - board.left - s.x, ev.clientY - board.top - s.y, -s.turn).x / z;
    const edge = at * side - pad[0];
    const free = clip.align === "center" || clip.keys?.x || clip.keys?.y;
    const w = Math.round(Math.min(7680, Math.max(least, free ? edge * 2 : edge + half)));
    if (free) return new Map([[clip.id, { w }]]);
    const now = block(measure(), { ...clip, w });
    const left = side > 0 ? -half : half - w;
    const to = turned((left + now.left + now.width / 2) * scale, 0, s.turn);
    const moved = { x: clip.x + to.x, y: clip.y + to.y };
    return new Map([[clip.id, changed(session, clip, { w, ...moved })]]);
  });
}

// where the box its lines wrap in goes, so the letters of a field lie on the drawn ones
export function fieldFor(c: Words, s: Spot, scale: number, fit: Fit) {
  const { left, width, height } = block(measure(), c);
  const z = scale * fit.k;
  // small fields make a phone zoom in, and a caret drawn at half size is easier to see
  const size = Math.max(16, (c.size * z) / 2);
  const grow = (c.size * z) / size;
  return {
    fontSize: size,
    width: (c.w * z) / grow,
    height: (height * z) / grow,
    transform: `translate(${s.x}px, ${s.y}px) rotate(${s.turn}deg) translate(${-(left + width / 2) * z}px, ${(-height / 2) * z}px) scale(${grow})`,
  };
}
