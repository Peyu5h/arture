import type { Op } from "@arture/schema";

const SIZE = /viewBox="0 0 (\d+) (\d+)"/;
const FADE = /<linearGradient id="(\w+)"[^>]*><stop stop-color="(#\w+)"\/>.*?stop-color="(#\w+)"/g;
const PATH = /<path fill="(?:(#\w+)|url\(#(\w+)\))" d="([^"]+)"/g;
type Box = { x: number; y: number; w: number; h: number };

// one of our own coloured drawings as a group of shapes, each of which takes a colour of its own.
// our pen writes only M, and l and c from point to point, so a shape is moved by its M alone
export function pieces(svg: string, box: Box, name: string, parentId: string): Op[] {
  const [, w = 0, h = 0] = (SIZE.exec(svg) ?? []).map(Number);
  const fades = new Map([...svg.matchAll(FADE)].map(([, id, top, foot]) => [id, [top!, foot!]]));
  const shapes = [...svg.matchAll(PATH)].map(([, fill, fade, d]) => ({
    fill: fill ?? { colors: fades.get(fade) ?? ["#000000"], angle: 180 },
    d: d!,
  }));
  if (!w || !h || !shapes.length) return [];
  const k = box.w / w;
  return [
    { op: "create", id: "tmp_1", type: "group", parentId, props: { name, ...box } },
    ...shapes.map(({ fill, d }, i): Op => {
      const at = edges(d);
      const [pw, ph] = [Math.max(1, at.right - at.x), Math.max(1, at.foot - at.y)];
      return {
        op: "create",
        id: `tmp_${i + 2}`,
        type: "path",
        parentId: "tmp_1",
        props: {
          name: `Shape ${i + 1}`,
          ...{ x: at.x * k, y: at.y * k, w: pw * k, h: ph * k, viewBox: [pw, ph] },
          d: d.replace(/M(-?\d+) ?(-?\d+)/g, (_, x, y) => `M${x - at.x} ${y - at.y}`),
          fill,
        },
      };
    }),
  ];
}

// the box round every point of a path, the handles of its curves included
function edges(d: string) {
  let [x, y, px, py, right, foot] = [Infinity, Infinity, 0, 0, -Infinity, -Infinity];
  const see = (ax: number, ay: number) => {
    [x, y] = [Math.min(x, ax), Math.min(y, ay)];
    [right, foot] = [Math.max(right, ax), Math.max(foot, ay)];
  };
  for (const [, cmd, rest] of d.matchAll(/([Mlc])([^MlcZ]*)/g)) {
    const n = (rest!.match(/-?\d+/g) ?? []).map(Number);
    if (cmd === "M") [px, py] = [0, 0];
    for (let i = 0; i < n.length; i += 2) see(px + n[i]!, py + n[i + 1]!);
    [px, py] = [px + n.at(-2)!, py + n.at(-1)!];
  }
  return { x, y, right, foot };
}
