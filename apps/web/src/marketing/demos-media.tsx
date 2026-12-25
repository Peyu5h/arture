"use client";

import { Crop, SlidersHorizontal } from "lucide-react";
import { Pointer } from "./pointer";
import { type Stage, useScript } from "./script";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
const film = (name: string) => `/landing/agents/film-${name}.webp`;
const you = (
  <span data-s="you" className="studio-cursor">
    <Pointer label="You" />
  </span>
);

// photo: drag the crop in by its corner, then lift the exposure
export function PhotoDemo() {
  const root = useScript(async (s: Stage) => {
    const value = s.el("value")!;
    const light = (v: number) => {
      value.textContent = `+${(v * 0.6).toFixed(1)}`;
      s.el("photo")!.style.filter = `brightness(${1 + v * 0.35}) saturate(${1 + v * 0.12})`;
    };
    light(0);
    s.set("crop", { top: "0%", left: "0%", right: "0%", bottom: "0%" });
    s.set("knob", { left: "0%" });
    s.set("you", { ...s.spot("room", 0.6, 1), opacity: 0 });
    await s.wait(0.6);
    await s.to("you", { opacity: 1 }, { duration: 0.2 });
    await s.click("you", "room", 1, 1);
    await Promise.all([
      s.to("crop", { right: ["0%", "14%"], bottom: ["0%", "12%"] }, { duration: 0.8 }),
      s.to("you", s.spot("room", 0.86, 0.88), { duration: 0.8 }),
    ]);
    await s.click("you", "room", 0, 0);
    await Promise.all([
      s.to("crop", { left: ["0%", "10%"], top: ["0%", "8%"] }, { duration: 0.7 }),
      s.to("you", s.spot("room", 0.1, 0.08), { duration: 0.7 }),
    ]);
    await s.wait(0.3);
    await s.click("you", "knob", 0.5, 0.5);
    await Promise.all([
      s.count(0, 1, 1, light),
      s.to("knob", { left: ["0%", "60%"] }, { duration: 1, ease: "linear" }),
      s.to("you", s.spot("track", 0.6, 0.5), { duration: 1, ease: "linear" }),
    ]);
    await s.to("you", { opacity: 0 }, { duration: 0.3 });
    await s.wait(2);
  });
  return (
    <div ref={root} className="demo flex h-full flex-col">
      <div className="min-h-0 flex-1 bg-canvas p-4">
        <div data-s="room" className="relative size-full overflow-hidden">
          {/* biome-ignore lint/performance/noImgElement: the photo being edited */}
          <img
            data-s="photo"
            src={film("knead")}
            alt=""
            loading="lazy"
            className="size-full object-cover"
            style={{ objectPosition: "50% 62%", filter: "brightness(1.35) saturate(1.12)" }}
          />
          <span
            data-s="crop"
            className="crop-dim absolute border border-white"
            style={{ top: "8%", left: "10%", right: "14%", bottom: "12%" }}
          >
            <i className="handle -right-1 -bottom-1" />
            <i className="handle -top-1 -left-1" />
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3 border-border border-t px-4 py-3">
        <Crop {...icon} className="text-fg" />
        <SlidersHorizontal {...icon} className="text-fg-muted" />
        <span className="text-fg-muted">Light</span>
        <span data-s="track" className="relative h-px flex-1 bg-border-strong">
          <span
            data-s="knob"
            className="absolute -top-1.5 -ml-1.5 size-3 rounded-full border border-fg bg-bg"
            style={{ left: "60%" }}
          />
        </span>
        <span data-s="value" className="w-8 text-right font-mono text-fg-muted">
          +0.6
        </span>
      </div>
      {you}
    </div>
  );
}

const CLIPS = ["flour", "oven", "slice"];
const BEFORE = "FRESH BREAD";
const AFTER = "OUT AT SEVEN";

// video: press a title on the picture to change it, drag it, then trim a clip by its edge
export function VideoDemo() {
  const root = useScript(async (s: Stage) => {
    const title = s.el("title")!;
    const show = (i: number) => {
      for (const [k] of CLIPS.entries()) s.set(`film-${k}`, { opacity: k === i ? 1 : 0 });
    };
    title.textContent = BEFORE;
    show(0);
    s.hide("pick", "you");
    s.set("move", { y: 0 });
    s.set("clip-1", { flexGrow: 1.6 });
    s.set("head", { left: "6%" });
    s.set("you", s.spot("player", 1.4, 0.9));
    await s.wait(0.8);
    await s.to("you", { opacity: 1 }, { duration: 0.2 });
    await s.click("you", "title", 0.5, 0.6);
    await s.to("pick", { opacity: 1 }, { duration: 0.1 });
    await s.wait(0.3);
    await s.count(BEFORE.length, 0, 0.3, (v) => {
      title.textContent = BEFORE.slice(0, Math.round(v)) || "\u200b";
    });
    await s.type("title", AFTER, 16);
    await s.click("you", "title", 0.5, 0.6);
    const from = s.spot("you", 0, 0);
    const down = s.box("player").h * 0.42;
    await Promise.all([
      s.to("move", { y: down }, { duration: 0.8 }),
      s.to("you", { y: from.y + down }, { duration: 0.8 }),
    ]);
    await s.wait(0.2);
    void s.to("pick", { opacity: 0 }, { duration: 0.2 }).catch(() => {});

    await s.click("you", "clip-1", 1, 0.5);
    await Promise.all([
      s.to("clip-1", { flexGrow: 0.9 }, { duration: 0.8 }),
      s.to(
        "you",
        { x: s.spot("clip-1", 1).x - s.box("lane").w * 0.115, y: s.spot("clip-1").y },
        { duration: 0.8 },
      ),
    ]);
    await s.to("you", { opacity: 0 }, { duration: 0.3 });

    const lane = s.box("lane");
    for (const [i] of CLIPS.entries()) {
      const c = s.box(`clip-${i}`);
      show(i);
      const pct = (x: number) => `${((x - lane.x) / lane.w) * 100}%`;
      await Promise.all([
        s.to("head", { left: [pct(c.x), pct(c.x + c.w)] }, { duration: 1.4, ease: "linear" }),
        s.to(`film-${i}`, { scale: [1, 1.08] }, { duration: 1.4, ease: "linear" }),
      ]);
    }
    await s.wait(0.6);
  });
  return (
    <div
      ref={root}
      className="demo grid h-full items-center gap-5 bg-canvas p-4 md:grid-cols-[220px_1fr] md:gap-8 md:px-10"
    >
      <div data-s="player" className="cut-player">
        {CLIPS.map((c, i) => (
          // biome-ignore lint/performance/noImgElement: a frame of the clip
          <img
            key={c}
            data-s={`film-${i}`}
            src={film(c)}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
            style={i ? { opacity: 0 } : undefined}
          />
        ))}
        <p data-s="move" className="cut-title">
          <span data-s="title">{AFTER}</span>
          <span data-s="pick" className="cut-pick" style={{ opacity: 0 }}>
            <i className="handle -top-1 -left-1" />
            <i className="handle -right-1 -bottom-1" />
          </span>
        </p>
      </div>
      <div className="min-w-0">
        <div className="flex justify-between font-mono text-2xs text-fg-subtle tabular-nums">
          {["0:00", "0:05", "0:10", "0:15"].map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div data-s="lane" className="relative mt-3 grid gap-1">
          <span className="flow-chip w-[52%] bg-accent text-accent-fg">Title</span>
          <div className="flex gap-0.5">
            {CLIPS.map((c, i) => (
              <span
                key={c}
                data-s={`clip-${i}`}
                className="flow-strip min-w-0"
                style={{ flex: `${[1.2, 0.9, 1.1][i]} 1 0`, backgroundImage: `url(${film(c)})` }}
              />
            ))}
            <span style={{ flex: "0.5 1 0" }} />
          </div>
          <span className="flow-chip bg-surface-active text-fg-muted">Slow guitar</span>
          <span data-s="head" className="flow-head" style={{ left: "6%", top: "-8px" }} />
        </div>
      </div>
      {you}
    </div>
  );
}
