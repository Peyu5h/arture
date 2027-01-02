import {
  bloom,
  cactus,
  carnivalMask,
  cutPaper,
  ghost,
  mapleLeaf,
  marigolds,
  move,
  pumpkin,
  rays,
  sugarSkull,
} from "@arture/assets/festive";
import { box, dice, oval, put, round, soft, times } from "@arture/assets/pen";
import { card } from "../festive/card";

// cut paper, marigolds and a sugar skull
export function muertos() {
  const c = card(1080, 1350, "#2a0f3a");
  c.draw(
    "Petals",
    times(40, (i) =>
      bloom(30 + ((i * 197) % 1040), 420 + ((i * 311) % 880), 16 + (i % 4) * 6, 8, 0.24),
    ).flat(),
    "#43205a",
  );
  c.art("Cut paper", cutPaper(), { x: -40, y: 0, size: 0.73 });
  c.art("Sugar skull", sugarSkull(), { x: 200, y: 300, size: 0.75 });
  c.art(
    "Marigolds",
    marigolds(
      times(15, (i) => [20 + i * 76, 1076 + (i % 2) * 22]),
      48,
    ),
    {},
  );
  c.write("Title", "Día de Muertos", "Rozha One", 142, [540, 1268, 1020], "#ffc93c");
  return c.ops;
}

// loud and green for the sixteenth of september
export function grito() {
  const c = card(1080, 1080, "#0a6b45");
  c.draw("Middle", box(0, 360, 1080, 720), "#fff6e6");
  c.art("Cut paper", cutPaper(["#d7141a", "#ffffff", "#ffc93c", "#ffffff", "#d7141a"]), {
    x: -40,
    y: -10,
    size: 0.73,
  });
  c.art("Cactus", cactus(), { x: -40, y: 440, size: 0.48 });
  c.art("Right cactus", cactus(["#2f8a4a", "#1f6a38", "#ffb52e"]), { x: 850, y: 530, size: 0.4 });
  c.write("Title", "¡VIVA\nMÉXICO!", "Anton", 190, [545, 640, 640], "#d7141a", { lineHeight: 1.1 });
  c.draw("Base", box(0, 960, 1080, 120), "#d7141a");
  c.write("Date", "16 DE SEPTIEMBRE", "Archivo Black", 54, [540, 1038, 1000], "#ffffff", {
    spacing: 6,
  });
  return c.ops;
}

// feathers and confetti for carnival
export function carnaval() {
  const c = card(1080, 1350, "#ffc31f");
  const d = dice(12);
  c.draw("Beams", rays(28, 1500, 540, 560), "#ffcf4a");
  for (const [name, color] of [
    ["Pink confetti", "#e4376b"],
    ["Teal confetti", "#18a0a8"],
    ["Purple confetti", "#6a2fb0"],
  ] as const)
    c.draw(
      name,
      times(26, () =>
        put(soft(0, 0, 26, 12, 4), { x: d.next() * 1080, y: d.next() * 900, turn: d.next() * 180 }),
      ).flat(),
      color,
    );
  c.art("Mask", carnivalMask(), { x: 60, y: 60, size: 0.87 });
  c.write("Title", "CARNAVAL", "Anton", 250, [540, 1180, 1020], "#6a2fb0", { spacing: 2 });
  c.write("Wish", "Vem pra rua!", "Pacifico", 84, [540, 1290, 900], "#c2185b");
  return c.ops;
}

// a pumpkin grinning in the dark
export function halloween() {
  const c = card(1080, 1350, { colors: ["#1c0f33", "#4a1f6a"], angle: 180 });
  c.draw("Moon", oval(540, 470, 340), "#ffe2a0");
  c.draw(
    "Bats",
    [
      [150, 230, 1, -8],
      [800, 180, 0.8, 10],
      [900, 520, 0.6, -6],
      [90, 560, 0.55, 12],
    ].flatMap(([x, y, s, t]) =>
      put(
        round(
          [
            [0, 30],
            [-26, 0],
            [-30, 30],
            [-130, -20],
            [-104, 50],
            [-60, 44],
            [-34, 74],
            [0, 96],
            [34, 74],
            [60, 44],
            [104, 50],
            [130, -20],
            [30, 30],
            [26, 0],
          ],
          1.4,
        ),
        { x: x!, y: y!, size: s!, turn: t! },
      ),
    ),
    "#7a4aa6",
  );
  c.art("Ghost", ghost(), { x: 90, y: 360, size: 0.36, turn: -8 });
  c.art("Pumpkin", pumpkin(), { x: 190, y: 340, size: 0.7 });
  c.draw("Ground", "M0 960C300 910 760 910 1080 960V1350H0Z", "#0f0820");
  c.write("Title", "Trick or Treat", "Baloo 2", 150, [540, 1120, 1040], "#ff8a1f");
  c.write("Small line", "31 OCTOBER", "Archivo Black", 50, [540, 1230, 900], "#ffe2a0", {
    spacing: 10,
  });
  return c.ops;
}

// only a ghost and a word
export function boo() {
  const c = card(1080, 1080, "#ff8a1f");
  c.art("Ghost", ghost(), { x: 220, y: 90, size: 0.8 });
  c.write("Title", "BOO", "Archivo Black", 300, [540, 1010, 1000], "#241436", { spacing: 10 });
  return c.ops;
}

// maple leaves around a quiet thank you
export function thanksgiving() {
  const c = card(1080, 1080, "#fbeedb");
  for (const [x, y, size, turn, a, b] of [
    [110, 130, 0.52, -34, "#d9481c", "#ffb25a"],
    [950, 150, 0.48, 28, "#e59a12", "#fff0c0"],
    [120, 950, 0.46, -140, "#a8321a", "#f0a860"],
    [960, 930, 0.52, 150, "#c9640f", "#ffd08a"],
    [520, 60, 0.3, 12, "#a8321a", "#f0a860"],
    [540, 1010, 0.28, 170, "#e59a12", "#fff0c0"],
  ] as const)
    c.art("Maple leaf", move(mapleLeaf([a, b]), { x: -450, y: -450 }), { x, y, size, turn });
  c.write(
    "Title",
    "Grateful,\nthankful, fed",
    "DM Serif Display",
    132,
    [540, 520, 860],
    "#5a2412",
    { lineHeight: 1.04 },
  );
  c.write("Wish", "Happy Thanksgiving", "Instrument Serif", 62, [540, 760, 800], "#a8321a", {
    italic: true,
  });
  return c.ops;
}
