import { Clapperboard } from "lucide-react";
import { type CSSProperties, Fragment } from "react";
import type { Stage } from "../script";
import type { Flow, Show } from "./flow";

const CLIPS = [
  { film: "flour", long: 5, line: ["Flour,", "water,", "salt."] },
  { film: "knead", long: 7, line: ["Fold", "it", "four", "times."] },
  { film: "oven", long: 6, line: ["Then", "a", "very", "hot", "oven."] },
  { film: "slice", long: 5, line: ["Now", "wait.", "Then", "slice."] },
];
const GAPS = [2.4, 3, 2];
// a wave that looks like speech, the same on server and browser
const wave = (seed: number, n: number) =>
  Array.from({ length: n }, (_, i) =>
    Math.round(26 + 70 * Math.abs(Math.sin(i * 1.7 + seed) * Math.cos(i * 0.61 + seed * 2))),
  );
const SHORT = 76;

function Clip({ i }: { i: number }) {
  const c = CLIPS[i]!;
  return (
    <div data-s={`clip-${i}`} className="flow-clip" style={{ flexGrow: c.long }}>
      <span data-s={`cap-${i}`} className="flow-chip bg-surface-active text-fg">
        {c.line.join(" ")}
      </span>
      <span
        className="flow-strip"
        style={{ backgroundImage: `url(/landing/agents/film-${c.film}.webp)` }}
      />
      <span className="flow-wave">
        {wave(i + 1, c.long * 3).map((h, k) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: bars of a fixed wave
          <i key={k} style={{ height: `${h}%` }} />
        ))}
      </span>
    </div>
  );
}

function Art() {
  return (
    <div className="flow-room flow-video">
      <div className="flow-player">
        {CLIPS.map((c, i) => (
          // biome-ignore lint/performance/noImgElement: a frame of the clip
          <img
            key={c.film}
            data-s={`film-${i}`}
            src={`/landing/agents/film-${c.film}.webp`}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
            style={i ? { opacity: 0 } : undefined}
          />
        ))}
        <p data-s="title" className="flow-title">
          <span data-s="title-0">SOURDOUGH</span>
          <span data-s="title-1">IN THIRTY SECONDS</span>
        </p>
        {CLIPS.map((c, i) => (
          <p
            key={c.film}
            data-s={`line-${i}`}
            className="flow-line"
            style={i ? { opacity: 0 } : undefined}
          >
            {c.line.map((w, k) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: words of a fixed line
              <Fragment key={k}>
                <span data-s={`word-${i}-${k}`}>{w}</span>{" "}
              </Fragment>
            ))}
          </p>
        ))}
      </div>
      <div className="flow-time">
        <p className="flex justify-between font-mono text-2xs text-fg-subtle">
          <span>bread, one take.mp4</span>
          <span data-s="clock">0:30</span>
        </p>
        <div data-s="lane" className="relative">
          <div data-s="track" className="flow-track" style={{ width: `${SHORT}%` }}>
            <span
              data-s="title-chip"
              className="flow-chip flow-chip-title bg-accent text-accent-fg"
            >
              Title
            </span>
            {CLIPS.map((c, i) => (
              <Fragment key={c.film}>
                <Clip i={i} />
                {GAPS[i] && (
                  <span data-s={`gap-${i}`} className="flow-gap" style={{ flexGrow: 0 }} />
                )}
              </Fragment>
            ))}
          </div>
          <span data-s="head" className="flow-head" style={{ left: 0 } as CSSProperties} />
        </div>
      </div>
    </div>
  );
}

const clock = (sec: number) => `0:${String(Math.round(sec)).padStart(2, "0")}`;

const DONE = "Done. 30 seconds, tall, ready to post";
async function play(s: Stage, show: Show) {
  const films = CLIPS.map((_, i) => s.el(`film-${i}`)!);
  const time = s.el("clock")!;
  const film = (i: number) => {
    s.set(films, { opacity: 0 });
    s.set(`film-${i}`, { opacity: 1, scale: 1 });
  };
  s.hide("agent", "you", "title-0", "title-1", "title-chip");
  s.set([...s.all("cap-"), ...s.all("line-")], { opacity: 0 });
  s.set("track", { width: "100%" });
  s.set("head", { left: "0%", opacity: 1 });
  GAPS.forEach((g, i) => {
    s.set(`gap-${i}`, { flexGrow: g, opacity: 1 });
    s.el(`gap-${i}`)?.removeAttribute("data-on");
  });
  s.set("agent", s.spot("lane", 0.9, -0.6));
  time.textContent = clock(41);
  film(0);

  // where nobody speaks
  show({ mood: "looking", say: "Listening to the whole take", step: 0 });
  const lane = s.box("track");
  const at = (id: string, f: number) => {
    const b = s.box(id);
    return ((b.x - lane.x + b.w * f) / lane.w) * 100;
  };
  for (const [i] of CLIPS.entries()) {
    film(i);
    await s.to("head", { left: `${at(`clip-${i}`, 1)}%` }, { duration: 0.6, ease: "linear" });
    if (!GAPS[i]) continue;
    s.el(`gap-${i}`)?.setAttribute("data-on", "");
    await s.to("head", { left: `${at(`gap-${i}`, 1)}%` }, { duration: 0.25, ease: "linear" });
  }

  show({ mood: "working", say: "Cutting three silences", step: 1 });
  s.set("head", { opacity: 0 });
  await s.to("agent", { opacity: 1 }, { duration: 0.2 });
  for (const [i] of GAPS.entries()) {
    await s.click("agent", `gap-${i}`, 0.5, 0.6);
    const left = 100 - ((100 - SHORT) * (i + 1)) / GAPS.length;
    await Promise.all([
      s.to(`gap-${i}`, { flexGrow: 0, opacity: 0 }, { duration: 0.4 }),
      s.to("track", { width: `${left}%` }, { duration: 0.4 }),
      s.count(41 - (11 * i) / 3, 41 - (11 * (i + 1)) / 3, 0.4, (v) => {
        time.textContent = clock(v);
      }),
    ]);
  }

  show({ say: "Adding captions, word by word", step: 2 });
  for (const [i] of CLIPS.entries()) {
    await s.go("agent", `cap-${i}`, 0.3, 0.7, 0.3);
    void s.come(`cap-${i}`, 6).catch(() => {});
  }
  show({ say: "Opening with a title", step: 3 });
  await s.click("agent", "title-chip", 0.4, 0.6);
  await s.come("title-chip", 6);
  await s.to("agent", { opacity: 0 }, { duration: 0.2 });

  // and it plays
  show({ mood: "happy", say: DONE, step: 4 });
  s.set("head", { opacity: 1 });
  const line = s.box("lane");
  const end = (i: number) => {
    if (i < 0) return 0;
    const b = s.box(`clip-${i}`);
    return ((b.x - line.x + b.w) / line.w) * 100;
  };
  const words = async (i: number, sec: number) => {
    const n = CLIPS[i]!.line.length;
    s.set(`line-${i}`, { opacity: 1 });
    for (let k = 0; k < n; k++) {
      s.el(`word-${i}-${k}`)?.setAttribute("data-on", "");
      await s.wait(sec / n);
      s.el(`word-${i}-${k}`)?.removeAttribute("data-on");
    }
    if (i < CLIPS.length - 1) s.hide(`line-${i}`);
  };
  for (const [i] of CLIPS.entries()) {
    film(i);
    const sec = i ? 1.5 : 1.9;
    await Promise.all([
      s.to("head", { left: [`${end(i - 1)}%`, `${end(i)}%`] }, { duration: sec, ease: "linear" }),
      s.to(`film-${i}`, { scale: [1, 1.09] }, { duration: sec, ease: "linear" }),
      words(i, sec),
      ...(i
        ? []
        : [
            s.to("title-0", { opacity: [0, 1], y: ["60%", "0%"] }, { duration: 0.45 }),
            s.wait(0.2).then(() => s.come("title-1", 8)),
          ]),
    ]);
    if (!i) s.hide("title-0", "title-1");
  }
}

export const video: Flow = {
  id: "video",
  name: "Video",
  Icon: Clapperboard,
  make: "video",
  ask: "Cut this take into a 30 second short, with captions",
  steps: ["Listens to the take", "Cuts the silences", "Adds captions", "Adds a title"],
  done: DONE,
  alt: "Arture listens to a clip about baking bread, cuts three silences, adds captions and a title, and plays the short",
  Art,
  play,
};
