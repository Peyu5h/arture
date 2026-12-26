import type { Pose } from "./mascot-moods";

const TURN = Math.PI * 2;
const [CX, CY, RX, RY] = [20, 24.2, 14.6, 13];
// where an eye sits on the globe, and how much of it shows from the front
const EYE = 0.392;
const FRONT = Math.cos(EYE);

// everything that moves, as one state that is only ever eased, so nothing can jump
export type Body = {
  turn: number;
  turning: number;
  rolling: boolean;
  phase: number;
  drift: number;
  squash: number;
  wobble: number;
  lean: number;
  sink: number;
  lid: number;
  smile: number;
  lens: number;
  gx: number;
  gy: number;
  // height and speed of a hop, and the springy squeeze it leaves behind
  up: number;
  rising: number;
  give: number;
  giving: number;
};

export type Wish = {
  pose: Pose;
  smile: boolean;
  lens: boolean;
  gaze: [number, number];
  // how much of the breathing is left before it rests
  breath: number;
  blink: number;
};

export const settled = (w: Wish): Body => ({
  turn: 0,
  turning: 0,
  rolling: false,
  phase: 0,
  drift: 0,
  squash: 0,
  wobble: 0,
  lean: w.pose.lean,
  sink: w.pose.sink,
  lid: w.pose.lid,
  smile: w.smile ? 1 : 0,
  lens: w.lens ? 1 : 0,
  gx: w.gaze[0],
  gy: w.gaze[1],
  up: 0,
  rising: 0,
  give: 0,
  giving: 0,
});

export function hop(b: Body, push: number) {
  b.rising = 62 * push;
  b.giving -= 2.4 * push;
}

// once round, like a globe
export function roll(b: Body) {
  if (b.turn > TURN - 0.5) b.turn -= TURN;
  b.rolling = true;
}

export function step(b: Body, w: Wish, dt: number) {
  const near = (v: number, to: number, rate: number) => v + (to - v) * (1 - Math.exp(-rate * dt));
  const { pose } = w;
  if (b.rolling) {
    // quick round the back, slower while the face is in front
    b.turning = near(b.turning, 6 * (1.15 - 0.6 * Math.cos(b.turn)), 6);
    b.rolling = b.turn < 4;
  } else {
    // on to the next time it faces us, and no further
    const rest = TURN * Math.ceil((b.turn - 0.5) / TURN);
    b.turning += (70 * (rest - b.turn) - 15 * b.turning) * dt;
  }
  b.turn += b.turning * dt;
  if (b.turn > TURN + 0.5) b.turn -= TURN;
  b.phase = (b.phase + pose.beat * TURN * dt) % TURN;
  b.drift = (b.drift + dt) % (TURN * 10);
  b.squash = near(b.squash, pose.squash * w.breath, 5);
  b.wobble = near(b.wobble, pose.wobble * w.breath, 4);
  b.lean = near(b.lean, pose.lean, 7);
  b.sink = near(b.sink, pose.sink, 7);
  b.lid = near(b.lid, pose.lid * w.blink, w.blink < 1 ? 60 : 28);
  b.smile = near(b.smile, w.smile ? 1 : 0, 16);
  b.lens = near(b.lens, w.lens ? 1 : 0, 11);
  b.gx = near(b.gx, w.gaze[0], 13);
  b.gy = near(b.gy, w.gaze[1], 13);
  if (b.up > 0 || b.rising > 0) {
    b.rising -= 330 * dt;
    b.up += b.rising * dt;
    if (b.up <= 0) {
      b.giving -= b.rising * 0.045;
      b.up = 0;
      b.rising = 0;
    }
  }
  b.giving += (-420 * b.give - 17 * b.giving) * dt;
  b.give += b.giving * dt;
}

const n = (v: number) => Math.round(v * 100) / 100;

// a closed curve through points around the middle, each pushed in or out a little
function outline(b: Body) {
  const count = 10;
  const at = (i: number) => {
    const a = (i / count) * TURN;
    const r =
      1 +
      b.wobble * (0.65 * Math.sin(2 * a + b.drift * 2.4) + 0.5 * Math.sin(3 * a - b.drift * 3.1));
    return [CX + RX * r * Math.cos(a), CY + RY * r * Math.sin(a)] as const;
  };
  let d = `M${n(at(0)[0])} ${n(at(0)[1])}`;
  for (let i = 0; i < count; i++) {
    const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c = [
      q[0] + (r[0] - p[0]) / 6,
      q[1] + (r[1] - p[1]) / 6,
      r[0] - (s[0] - q[0]) / 6,
      r[1] - (s[1] - q[1]) / 6,
    ];
    d += `C${c.map(n).join(" ")} ${n(r[0])} ${n(r[1])}`;
  }
  return `${d}Z`;
}

// what to draw: the attributes of every part
export function shape(b: Body) {
  const q = b.squash * Math.sin(b.phase) + b.give;
  const [wide, tall] = [1 + q, 1 - q];
  const y = b.sink - b.up;
  // it stands on its lowest point whatever its height
  const foot = CY + RY;
  const eye = (side: number) => {
    const a = b.turn + side * EYE;
    const seen = Math.max(0, Math.cos(a) / FRONT);
    return { x: n(CX + (RX - 0.2) * Math.sin(a)), seen: n(seen) };
  };
  const asleep = Math.max(0, 1 - b.lid * 4) * (1 - b.smile);
  const [left, right] = [eye(-1), eye(1)];
  const open = n(Math.max(0, b.lid * (1 - b.smile)));
  const line = `M-2.9 ${n(0.7 * b.smile)}q2.9 ${n(-3.4 * b.smile + 2.6 * asleep)} 5.8 0`;
  return {
    body: `translate(0 ${n(y)}) rotate(${n(b.lean)} ${CX} ${foot}) translate(${CX} ${foot}) scale(${n(wide)} ${n(tall)}) translate(${-CX} ${-foot})`,
    outline: outline(b),
    hat: `translate(${n(1.3 * Math.sin(b.turn))} ${n(-6 * Math.max(0, b.give) - b.up * 0.12)}) rotate(${n(-5 + 5 * Math.sin(b.phase - 0.9) * Math.min(1, b.squash * 14) + 3 * Math.sin(b.turn))} ${CX} 14)`,
    stalk: `translate(${n(4 * Math.sin(b.turn))} 0)`,
    eyes: [left, right].map((e) => ({
      at: `translate(${e.x} 24.5) scale(${e.seen} 1)`,
      open: `scale(1 ${open})`,
      line,
      closed: n(Math.max(b.smile, asleep)),
    })),
    pupil: `translate(${n(b.gx)} ${n(b.gy + 0.3)}) scale(${n(1 + 0.25 * b.lens)})`,
    lens: `translate(${right.x} 24.5) scale(${n(b.lens * right.seen)})`,
  };
}
