import { box, hole, type Ink, oval, put, ring, soft, stroke, times } from "./pen.ts";
import type { Art } from "./types.ts";

const punched = (w: number, h: number, holes: number): Ink => [
  ...box(0, 0, w, h),
  ...times(holes, (i) =>
    [34, h - 74].flatMap((y) => hole(soft((w / holes) * (i + 0.5) - 22, y, 44, 40, 10))),
  ).flat(),
];
const art = (name: string, tags: string, w: number, h: number, ink: Ink): Art => ({
  name,
  tags,
  use: "holder for pictures",
  w,
  h,
  ink,
});
export const THINGS: Art[] = [
  art("film strip", "movie cinema camera photos negative", 1600, 560, [
    ...punched(1600, 560, 20),
    ...times(3, (i) => hole(soft(28 + i * 522, 108, 500, 344, 14))).flat(),
  ]),
  art("photo booth strip", "photos polaroid memories party", 460, 1400, [
    ...box(0, 0, 460, 1400),
    ...times(4, (i) => hole(box(34, 34 + i * 318, 392, 294))).flat(),
  ]),
  art("polaroid pair", "photos snapshots memories travel", 1400, 1000, [
    ...[
      [380, 480, -8],
      [1000, 520, 7],
    ].flatMap(([x, y, turn]) =>
      put([...box(-300, -360, 600, 720), ...hole(box(-256, -316, 512, 512))], {
        x: x!,
        y: y!,
        turn: turn!,
      }),
    ),
  ]),
  art("phone frame", "mobile app screen device mockup social media", 700, 1400, [
    ...soft(0, 0, 700, 1400, 110),
    ...hole(soft(26, 26, 648, 1348, 88)),
    ...soft(255, 52, 190, 44, 22),
  ]),
  art("browser window frame", "website screen laptop app mockup", 1600, 1000, [
    ...soft(0, 0, 1600, 1000, 36),
    ...hole(soft(14, 92, 1572, 894, 22)),
    ...times(3, (i) => hole(oval(56 + i * 46, 46, 14))).flat(),
    ...hole(soft(420, 26, 760, 42, 20)),
  ]),
  art("laptop frame", "computer screen device mockup website work", 1600, 960, [
    ...soft(200, 0, 1200, 820, 44),
    ...hole(box(236, 40, 1128, 730)),
    ...soft(0, 836, 1600, 90, 40),
    ...hole(soft(680, 836, 240, 26, 12)),
  ]),
  ...[
    art("ticket with stub", "admission event concert cinema entry pass", 1500, 600, [
      ...soft(0, 0, 1500, 600, 34),
      ...hole(oval(1120, 0, 44)),
      ...hole(oval(1120, 600, 44)),
      ...times(12, (i) => hole(box(1115, 66 + i * 40, 10, 22))).flat(),
      ...hole(soft(36, 36, 1012, 528, 18)),
      ...soft(44, 44, 996, 512, 14),
    ]),
    art("coupon", "voucher discount cut out sale offer", 1400, 640, [
      ...times(28, (i) => [14, 616].flatMap((y) => box(18 + i * 49, y, 32, 9))).flat(),
      ...times(12, (i) => [14, 1377].flatMap((x) => box(x, 30 + i * 49, 9, 32))).flat(),
      ...put(
        [
          ...ring(0, -20, 24, 8),
          ...ring(0, 20, 24, 8),
          ...stroke(
            [
              [20, -12],
              [100, 26],
            ],
            9,
          ),
          ...stroke(
            [
              [20, 12],
              [100, -26],
            ],
            9,
          ),
        ],
        { x: 150, y: 18, size: 0.62 },
      ),
    ]),
  ].map((a): Art => ({ ...a, use: "label behind words" })),
];
