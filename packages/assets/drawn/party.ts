import { box, dice, hole, oval, type Pt, put, round, stroke, times } from "./pen.ts";
import {
  arch,
  balloons,
  bunting,
  burst,
  cake,
  confetti,
  gift,
  lights,
  type Paint,
} from "./props.ts";
import type { Art } from "./types.ts";

const WARM = ["#e4572e", "#f4b942", "#2f7f79", "#f2a7a0", "#24406b"];
const SOFT = ["#e9a48f", "#f3d9b1", "#a9bfa8", "#d9b3bd", "#b98b53"];
const LOOKS: [name: string, tags: string, colours: string[]][] = [
  ["bright", "colourful kids birthday fun", WARM],
  ["pastel", "soft cream baby shower gentle", SOFT],
];
const LINE: Pt[] = times(9, (i) => [i * 40 - 160, i % 2 ? 26 : -26]);

const painted = LOOKS.flatMap(([look, more, c]): Art[] => {
  const art = (
    name: string,
    tags: string,
    use: Art["use"],
    w: number,
    h: number,
    paint: Paint,
  ): Art => ({
    name: `${name} ${look}`,
    tags: `${tags} ${more}`,
    use,
    w,
    h,
    paint,
  });
  return [
    art(
      "bunting flags",
      "party celebration flags birthday festival opening",
      "border or garland",
      1600,
      400,
      bunting(c),
    ),
    art(
      "string lights",
      "party lights bulbs garden evening festival",
      "border or garland",
      1600,
      300,
      lights(c),
    ),
    art(
      "balloon bunch",
      "party balloons birthday celebration opening",
      "spot illustration",
      1000,
      1200,
      balloons(c),
    ),
    art(
      "balloon arch",
      "party balloons birthday opening celebration garland",
      "border or garland",
      1600,
      960,
      arch(c),
    ),
    art(
      "confetti corner",
      "party celebration scatter new year",
      "corner decoration",
      1000,
      1000,
      confetti(c, 1000, 1000, 110, (x, y) => Math.max(0, 1 - Math.hypot(x, y) * 1.05) ** 1.2),
    ),
    art(
      "falling confetti",
      "party celebration scatter new year winner",
      "background texture",
      1000,
      1250,
      confetti(c, 1000, 1250, 130, (_, y) => 0.85 * (1 - y) ** 1.5 + 0.06),
    ),
    art(
      "gift box",
      "present ribbon birthday sale christmas",
      "spot illustration",
      1000,
      1000,
      gift(c),
    ),
    art(
      "birthday cake",
      "cake candles party kids sweet dessert",
      "spot illustration",
      1000,
      1000,
      cake(c),
    ),
  ];
});
const PLAIN: Art[] = [
  {
    name: "firework",
    tags: "new year celebration burst night festival diwali",
    use: "party decoration",
    w: 1000,
    h: 1000,
    ink: [...burst(500, 500, 440, 28, 3), ...oval(500, 500, 22)],
  },
  {
    name: "fireworks sky",
    tags: "new year celebration burst night festival diwali",
    use: "party decoration",
    w: 1600,
    h: 1000,
    ink: [
      ...burst(420, 400, 340, 24, 5),
      ...burst(1130, 560, 390, 28, 8),
      ...burst(880, 190, 160, 16, 4),
    ],
  },
  {
    name: "paper streamers",
    tags: "ribbon party new year celebration",
    use: "party decoration",
    w: 1000,
    h: 1000,
    ink: times(7, (i) => {
      const d = dice(i + 3);
      const x = 80 + i * 140;
      const long = d.from(420, 900);
      return stroke(
        times(13, (k): Pt => [x + Math.sin(k * 1.25 + i) * 46, (k / 12) * long]),
        (t) => 26 - 14 * t,
      );
    }).flat(),
  },
  {
    name: "paper garland",
    tags: "scallop fringe party table",
    use: "border or garland",
    w: 1600,
    h: 260,
    ink: times(16, (i) => [
      ...round(
        [
          [i * 100 + 6, 30],
          [i * 100 + 94, 30],
          [i * 100 + 94, 130],
          [i * 100 + 50, 210],
          [i * 100 + 6, 130],
        ],
        6,
      ),
      ...hole(oval(i * 100 + 50, 112, 20)),
      ...box(i * 100, 14, 100, 12),
    ]).flat(),
  },
  {
    name: "zigzag scraps",
    tags: "memphis retro eighties fun pattern squiggle",
    use: "party decoration",
    w: 1000,
    h: 1000,
    ink: times(9, (i) =>
      put(stroke(LINE, 24), {
        x: 180 + (i % 3) * 320,
        y: 170 + Math.floor(i / 3) * 330,
        turn: i * 47,
        size: 0.62,
      }),
    ).flat(),
  },
];
export const PARTY: Art[] = [...painted, ...PLAIN];
