import { bow, box, oval, type Pt, round, stroke, times } from "../pen.ts";
import { hands, type Wear, wear } from "./clothes.ts";
import { behind, darker, type Hair, mid, over } from "./hair.ts";
import type { Paint } from "./leaf.ts";

// people from the waist up, without faces, 800 by 1000. they hold the place for a real photo
export type Look = {
  skin?: string;
  hair?: Hair;
  tone?: string;
  wear?: Wear;
  c?: [main: string, over: string, trim: string];
  moustache?: boolean;
  beard?: boolean;
  glasses?: boolean;
  greet?: boolean;
  shawl?: string;
};

const HEAD = mid([
  [400, 130],
  [330, 138],
  [286, 190],
  [278, 280],
  [292, 370],
  [340, 440],
  [400, 462],
]);

export function person({
  skin = "#b97a4f",
  hair = "short",
  tone = "#22191a",
  wear: w = "jacket",
  c = ["#ffffff", "#7c2230", "#f2c14e"],
  moustache,
  beard,
  glasses,
  greet,
  shawl,
}: Look = {}): Paint {
  return [
    ...(behind[hair]?.(tone) ?? []),
    [
      darker(skin, 0.86),
      mid([
        [400, 400],
        [346, 400],
        [340, 500],
        [300, 560],
        [400, 600],
      ]),
    ],
    ...wear[w](c),
    ...(shawl
      ? ([
          [
            shawl,
            [
              ...round(
                [
                  [300, 530],
                  [336, 560],
                  [320, 760],
                  [330, 1100],
                  [230, 1100],
                  [214, 760],
                  [250, 560],
                ],
                8,
              ),
              ...round(
                [
                  [500, 530],
                  [464, 560],
                  [480, 760],
                  [470, 1100],
                  [570, 1100],
                  [586, 760],
                  [550, 560],
                ],
                8,
              ),
            ],
          ],
          [
            "#00000018",
            [
              ...box(232, 900, 96, 14),
              ...box(472, 900, 96, 14),
              ...box(232, 930, 96, 14),
              ...box(472, 930, 96, 14),
            ],
          ],
        ] as Paint)
      : []),
    [darker(skin, 0.92), [...oval(276, 300, 24, 40), ...oval(524, 300, 24, 40)]],
    [skin, HEAD],
    [
      darker(skin, 0.9),
      stroke(
        bow([352, 436], [448, 436], -0.14).map((b) => b.p),
        5,
      ),
    ],
    ...over[hair](tone, c[2]),
    ...(beard
      ? ([
          [
            "#22191a",
            round([
              [276, 300],
              [292, 350],
              [330, 356],
              [400, 346],
              [470, 356],
              [508, 350],
              [524, 300],
              [520, 420],
              [470, 510],
              [400, 540],
              [330, 510],
              [280, 420],
            ]),
          ],
        ] as Paint)
      : []),
    ...(moustache
      ? ([
          [
            hair === "turban" ? "#22191a" : tone,
            round([
              [400, 364],
              [350, 372],
              [318, 396],
              [360, 396],
              [400, 384],
              [440, 396],
              [482, 396],
              [450, 372],
            ]),
          ],
        ] as Paint)
      : []),
    ...(glasses
      ? ([
          [
            "#22191a",
            [
              ...times(2, (i) =>
                stroke(
                  times(
                    13,
                    (k): Pt => [
                      346 + i * 108 + 42 * Math.cos((k / 12) * 6.28),
                      290 + 34 * Math.sin((k / 12) * 6.28),
                    ],
                  ),
                  7,
                ),
              ).flat(),
              ...box(386, 282, 28, 7),
            ],
          ],
        ] as Paint)
      : []),
    ...(greet ? hands(skin, w === "jacket" || w === "kurta" ? c[0] : c[1], c[2]) : []),
  ];
}
export const PEOPLE: Record<string, Look> = {
  leader: { greet: true, moustache: true, shawl: "#f08a24" },
  elder: {
    skin: "#a86a42",
    hair: "bald",
    tone: "#e6e2dc",
    c: ["#fffaf0", "#24406b", "#d9a13a"],
    glasses: true,
    moustache: true,
  },
  lady: {
    skin: "#c4875b",
    hair: "bun",
    wear: "saree",
    c: ["#c8213f", "#f7c548", "#ffd98a"],
    greet: true,
  },
  youth: { skin: "#a9683f", hair: "side", wear: "kurta", c: ["#fffaf0", "#fffaf0", "#d9a13a"] },
  sardar: {
    skin: "#b97a4f",
    hair: "turban",
    tone: "#e07a1f",
    c: ["#ffffff", "#2c3a5c", "#ffe08f"],
    beard: true,
  },
  woman: { skin: "#d19a6c", hair: "long", wear: "dupatta", c: ["#0f7173", "#ffb627", "#fff3d6"] },
  man: { skin: "#c68c60", hair: "short", wear: "suit", c: ["#26304a", "#ffffff", "#c8213f"] },
  friend: {
    skin: "#8f5a38",
    hair: "short",
    wear: "shirt",
    c: ["#7fb3d9", "#ffffff", "#ffffff"],
    glasses: true,
  },
  cap: {
    skin: "#c68c60",
    hair: "cap",
    tone: "#f7f4ec",
    wear: "kurta",
    c: ["#dfeee6", "#dfeee6", "#0f6f5c"],
  },
  scarf: {
    skin: "#d19a6c",
    hair: "scarf",
    tone: "#7a5ea8",
    wear: "kurta",
    c: ["#8f76ba", "#ffffff", "#ffe2a8"],
  },
};
