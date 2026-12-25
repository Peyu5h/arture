import {
  cactus,
  cap,
  cloud,
  fish,
  H,
  land,
  type Paint,
  peak,
  pines,
  scene,
  stars,
  town,
  W,
  weed,
} from "./land.ts";
import { box, oval, poly, put, spin, stroke, times } from "./pen.ts";
import type { Art } from "./types.ts";

const [cityBack, cityFront] = [town(3, 800, 190, 420, 96), town(8, 900, 120, 330, 130)];

export const SCENES: Art[] = [
  scene("sunrise hills", "landscape morning countryside nature calm travel farm", [
    ["#f7d9b0>#fbeed8", box(0, 0, W, H)],
    ["#ef8a5a", oval(1080, 470, 150)],
    ["#e9b48f", land([560, 470, 540, 440, 520, 480, 560])],
    ["#c08a72", land([640, 600, 520, 620, 560, 640, 580])],
    ["#7f6a63", land([760, 660, 720, 640, 740, 660, 720])],
    ["#4a4a50", land([840, 860, 780, 860, 800, 850, 800])],
  ]),
  scene("mountain lake", "landscape mountains pine trees outdoors hiking camping travel", [
    ["#bfd9d6>#f3ead6", box(0, 0, W, H)],
    ["#f2b56b", oval(420, 330, 80)],
    ["#8fb0b0", [...peak(1180, 640, 460, 460), ...peak(520, 640, 420, 330)]],
    ["#f6f2e8", [...cap(1180, 640, 460, 460), ...cap(520, 640, 420, 330)]],
    [
      "#5b8787",
      [...peak(860, 660, 420, 390), ...peak(120, 660, 380, 270), ...peak(1540, 660, 330, 280)],
    ],
    ["#f6f2e8", cap(860, 660, 420, 390)],
    ["#77a7a8", box(0, 650, W, 400)],
    [
      "#8fbab8",
      times(11, (i) => box(120 + ((i * 397) % 1300), 690 + i * 22, 190 - i * 7, 5)).flat(),
    ],
    [
      "#2f5a55",
      [
        ...land([800, 870, 930, 980, 940, 870, 780]),
        ...pines(4, 9, (x) => (x < 800 ? 830 + x * 0.12 : 1020 - (x - 800) * 0.24), 150, 330),
      ],
    ],
  ]),
  scene("sunset sea", "beach ocean evening summer holiday water sun", [
    ["#f28b5b>#f9d9a0", box(0, 0, W, 580)],
    ["#fff0c9", oval(800, 540, 170)],
    ["#e2674a", cloud(330, 250, 1.3)],
    ["#e2674a", cloud(1260, 180, 1.6)],
    ["#2f6f7e>#1d4a5e", box(0, 560, W, 460)],
    [
      "#fbd9a0",
      times(9, (i) => box(800 - (150 - i * 9), 590 + i * 34, 300 - i * 18, 7 + (i % 2) * 4)).flat(),
    ],
    ["#4c8d98", times(16, (i) => box((i * 431) % 1500, 600 + i * 24, 130, 5)).flat()],
  ]),
  scene("city at dusk", "skyline buildings town night urban business travel", [
    ["#2b3a67>#e58f6b", box(0, 0, W, H)],
    ["#f8dca0", oval(1180, 300, 70)],
    ["#4a4b78", cityBack[0]],
    ["#f2c879", cityBack[1]],
    ["#1f2444", cityFront[0]],
    ["#f8dca0", cityFront[1]],
  ]),
  scene("desert dunes", "sand cactus hot summer western travel boho", [
    ["#f6cf9a>#fbe9cc", box(0, 0, W, H)],
    ["#e4703f", oval(470, 330, 130)],
    ["#e8a56c", land([620, 540, 610, 500, 600, 540, 600])],
    ["#d4824b", land([700, 740, 620, 730, 690, 600, 690])],
    ["#ab5a35", land([860, 780, 850, 830, 760, 850, 800])],
    ["#3f5c4b", [...cactus(1230, 830, 1.25), ...cactus(250, 850, 0.8)]],
  ]),
  scene("starry night", "moon stars sky sleep dark calm lullaby evening", [
    ["#0f1b3d>#2f4a7a", box(0, 0, W, H)],
    ["#f7efd2", stars(6, 130, 720)],
    ["#f5e3a8", oval(1190, 260, 100)],
    ["#142247", oval(1235, 235, 88)],
    ["#22365f", land([760, 700, 780, 690, 760, 700, 760])],
    [
      "#101a33",
      [...land([880, 850, 880, 830, 880, 850, 870]), ...pines(9, 15, () => 890, 90, 210)],
    ],
  ]),
  scene("under the sea", "ocean fish water kids swim aquarium summer", [
    ["#7fc6cc>#1f5f7e", box(0, 0, W, H)],
    [
      "#a9dcdc55",
      [
        ...poly([300, 0], [460, 0], [360, 1000], [60, 1000]),
        ...poly([820, 0], [1040, 0], [1120, 1000], [780, 1000]),
      ],
    ],
    ["#f0a35a", [...fish(520, 380, 1.3), ...fish(700, 470, 0.9), ...fish(390, 500, 0.8)]],
    ["#f5d9a0", [...fish(1190, 300, 1, true), ...fish(1330, 390, 0.75, true)]],
    [
      "#d9f0ee",
      times(14, (i) => oval(900 + Math.sin(i * 2.1) * 60, 800 - i * 52, 6 + (i % 4) * 4)).flat(),
    ],
    ["#e6cf9f", land([900, 880, 920, 890, 930, 880, 910])],
    ["#2f7f6d", times(9, (i) => weed(90 + i * 178, 180 + ((i * 73) % 190), i)).flat()],
    [
      "#d96a5b",
      times(6, (i) =>
        stroke(
          [
            [1290, 930],
            [1290 + (i - 2.5) * 30, 830],
            [1290 + (i - 2.5) * 62, 730 + Math.abs(i - 2.5) * 26],
          ],
          22,
        ),
      ).flat(),
    ],
  ]),
  scene("outer space", "planets stars galaxy science kids astronomy rocket", [
    ["#141a35>#2a2f58", box(0, 0, W, H)],
    ["#f3ecd4", stars(14, 170, 1000)],
    ["#e4704a", oval(1180, 380, 190)],
    [
      "#c4553a",
      [...oval(1110, 320, 40, 26), ...oval(1240, 440, 56, 34), ...oval(1190, 260, 28, 18)],
    ],
    ["#f0bf6a", oval(390, 640, 120)],
    ["#d9a04a", box(276, 610, 228, 22)],
    ["#f5e2b8", put([...oval(0, 0, 230, 50)], { x: 390, y: 640, turn: -18 })],
    [
      "#f0bf6a",
      put(poly([-125, 8], [-60, 12], [60, 12], [125, 8], [100, -80], [0, -122], [-100, -80]), {
        x: 390,
        y: 640,
        turn: -18,
      }),
    ],
    ["#6fb0b0", oval(760, 220, 52)],
    ["#dfe3ea", oval(860, 820, 34)],
  ]),
  scene("snowy forest", "winter christmas snow trees cold holiday", [
    ["#a9c3d6>#e8eff2", box(0, 0, W, H)],
    ["#fbf6e6", oval(420, 260, 78)],
    ["#8ca9bd", pines(21, 24, () => 660, 190, 330)],
    ["#dfe9ee", land([650, 620, 660, 610, 650, 620, 650])],
    ["#4a6b80", pines(31, 13, () => 800, 230, 420)],
    ["#f7fafb", land([790, 760, 800, 750, 790, 770, 800])],
    ["#ffffff", stars(44, 110, 980)],
  ]),
  scene("spring meadow", "flowers field garden easter sunny kids nature", [
    ["#bfe0ea>#f4f3da", box(0, 0, W, H)],
    ["#f6c94f", oval(1290, 220, 90)],
    ["#ffffff", [...cloud(420, 230, 1.5), ...cloud(860, 150, 1)]],
    ["#9cc58a", land([600, 520, 590, 500, 580, 520, 600])],
    ["#6fa868", land([720, 690, 610, 700, 660, 710, 680])],
    ["#4f8a55", land([860, 820, 850, 790, 850, 820, 850])],
    ...(["#e8604c", "#ffffff", "#f4b942"] as const).map((c, k): Paint[number] => [
      c,
      times(20, (i) => {
        const x = 30 + (i * 3 + k) * 26.4;
        const y = 870 + ((i * 97 + k * 53) % 120);
        return times(5, (p) => oval(...spin(p * 72, 11, x, y), 9)).flat();
      }).flat(),
    ]),
  ]),
  scene("open road", "travel trip car drive holiday highway mountains", [
    ["#f4b77c>#fbe6c4", box(0, 0, W, H)],
    ["#fff3d6", oval(800, 470, 110)],
    ["#b87b6a", [...peak(300, 560, 420, 260), ...peak(1300, 560, 460, 310)]],
    ["#8a5a55", [...peak(660, 570, 300, 140), ...peak(1010, 570, 260, 110)]],
    ["#6f7f56", box(0, 555, W, 460)],
    ["#4a4a50", poly([770, 555], [830, 555], [1330, 1010], [270, 1010])],
    [
      "#f7ead2",
      [
        ...poly([797, 575], [803, 575], [806, 620], [794, 620]),
        ...poly([792, 650], [808, 650], [814, 730], [786, 730]),
        ...poly([782, 780], [818, 780], [832, 940], [768, 940]),
      ],
    ],
  ]),
];
