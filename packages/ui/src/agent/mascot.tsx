"use client";

import { useInView, useReducedMotion } from "motion/react";
import { type RefObject, useEffect, useRef, useState } from "react";
import { type Body, hop, settled, shape, step, type Wish } from "./mascot-body";
import { type Mood, POSES } from "./mascot-moods";

export type { Mood };

const NAP = 60_000;
const line = { fill: "none", stroke: "var(--accent)", strokeLinecap: "round" } as const;

// left alone with nothing to do it nods off, and wakes when the pointer moves
function useNap(on: boolean) {
  const [asleep, setAsleep] = useState(false);
  useEffect(() => {
    if (!on) return setAsleep(false);
    let t = window.setTimeout(() => setAsleep(true), NAP);
    let last = 0;
    const wake = () => {
      const now = performance.now();
      if (now - last < 500) return;
      last = now;
      setAsleep(false);
      clearTimeout(t);
      t = window.setTimeout(() => setAsleep(true), NAP);
    };
    window.addEventListener("pointermove", wake);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointermove", wake);
    };
  }, [on]);
  return asleep;
}

const wish = (mood: Mood, smile = false): Wish => ({
  pose: POSES[mood],
  smile: smile || mood === "happy",
  lens: mood === "looking",
  gaze: POSES[mood].gaze ?? [0, 0],
  breath: 1,
  blink: 1,
});

// writes a part only when it has changed
function painter(svg: SVGSVGElement) {
  const was = new Map<string, string>();
  const parts = new Map<string, Element[]>();
  for (const el of svg.querySelectorAll<SVGElement>("[data-m]")) {
    const name = el.dataset.m ?? "";
    parts.set(name, [...(parts.get(name) ?? []), el]);
  }
  const set = (part: string, name: string, value: string | number, i = 0) => {
    const key = part + name + i;
    if (was.get(key) === `${value}`) return;
    was.set(key, `${value}`);
    parts.get(part)?.[i]?.setAttribute(name, `${value}`);
  };
  return (body: Body) => {
    const s = shape(body);
    set("body", "transform", s.body);
    set("outline", "d", s.outline);
    set("hat", "transform", s.hat);
    set("stalk", "transform", s.stalk);
    set("lens", "transform", s.lens);
    for (const [i, e] of s.eyes.entries()) {
      set("eye", "transform", e.at, i);
      set("open", "transform", e.open, i);
      set("pupil", "transform", s.pupil, i);
      set("closed", "d", e.line, i);
      set("closed", "opacity", e.closed, i);
    }
  };
}

// one state eased towards the mood on every frame. resting it only draws when it blinks or the
// pointer moves, so a waiting panel costs nothing
function useLife(
  ref: RefObject<SVGSVGElement | null>,
  body: RefObject<Body>,
  mood: Mood,
  smile: boolean,
  on: boolean,
  watch: (() => Element | null | undefined) | undefined,
) {
  const target = useRef(watch);
  target.current = watch;
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const pose = POSES[mood];
    const paint = painter(svg);
    if (!on) {
      body.current = settled(wish(mood, smile));
      return paint(body.current);
    }
    const start = performance.now();
    let [last, until, frame, looked, blinked, timer] = [start, start + 6000, 0, 0, 0, 0];
    let at: [number, number] = pose.gaze ?? [0, 0];
    const rests = mood === "idle" || mood === "asleep" || mood === "sad";
    if (pose.hop) hop(body.current, pose.hop);

    const lookAt = (x: number, y: number) => {
      const r = svg.getBoundingClientRect();
      const [dx, dy] = [x - (r.left + r.width / 2), y - (r.top + r.height / 2)];
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 160);
      at = [(dx / d) * 1.8 * k, (dy / d) * 1.6 * k];
    };
    const draw = (now: number) => {
      // a tab that was away does not catch up
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      const t = (now - start) / 1000;
      if (target.current && !pose.gaze && now - looked > 90) {
        looked = now;
        const r = target.current()?.getBoundingClientRect();
        if (r) lookAt(r.left, r.top);
      } else if (!target.current && pose.roam)
        at =
          pose.roam === "round"
            ? [1.6 * Math.sin(t * 2.4), -0.5 + 1.1 * Math.cos(t * 2.4)]
            : [1.7 * Math.sin(t * 3.4), 0.8];
      step(
        body.current,
        {
          ...wish(mood, smile),
          gaze: at,
          breath: rests ? Math.min(1, Math.max(0, (until - now) / 1500)) : 1,
          blink: now - blinked < 110 ? 0.05 : 1,
        },
        dt,
      );
      paint(body.current);
      frame = !rests || now < until ? requestAnimationFrame(draw) : 0;
    };
    const wake = (ms: number) => {
      const now = performance.now();
      until = Math.max(until, now + ms);
      if (frame) return;
      last = now;
      frame = requestAnimationFrame(draw);
    };
    const blink = () => {
      timer = window.setTimeout(
        () => {
          blinked = performance.now();
          wake(320);
          blink();
        },
        2400 + Math.random() * 3000,
      );
    };
    const look = (e: PointerEvent) => {
      if (target.current) return;
      lookAt(e.clientX, e.clientY);
      wake(900);
    };
    wake(6000);
    if (mood !== "asleep") blink();
    const follows = !pose.gaze && !pose.roam;
    if (follows) window.addEventListener("pointermove", look, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener("pointermove", look);
    };
  }, [ref, body, mood, smile, on]);
}

// arture's mascot: an ink drop with eyes in a beret; flat, no glow. while it works it rolls and
// stretches, and every mood flows into the next. watch is the thing its eyes stay on
export function Mascot({
  mood: told = "idle",
  size = 24,
  watch,
  className,
}: {
  mood?: Mood;
  size?: number;
  watch?: (() => Element | null | undefined) | undefined;
  className?: string;
}) {
  const still = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref);
  const [hover, setHover] = useState(false);
  const [poked, setPoked] = useState(false);
  const on = seen && !still;
  const asleep = useNap(on && told === "idle" && !watch);
  const mood = poked ? "happy" : asleep && !hover ? "asleep" : told;
  const body = useRef<Body>(null as unknown as Body);
  body.current ??= settled(wish(told));
  // react draws the first frame only; after that the parts are moved directly
  const [first] = useState(() => shape(body.current));
  useLife(ref, body, mood, hover, on, watch);

  useEffect(() => {
    if (!poked) return;
    const t = setTimeout(() => setPoked(false), 900);
    return () => clearTimeout(t);
  }, [poked]);

  return (
    <svg
      ref={ref}
      viewBox="0 0 40 40"
      width={size}
      height={size}
      aria-hidden="true"
      data-mood={mood}
      className={className}
      style={{ overflow: "visible" }}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onPointerDown={() => {
        // enough of a push to go all the way round
        body.current.turning = 15;
        setPoked(true);
      }}
    >
      <g data-m="body" transform={first.body}>
        <path data-m="outline" d={first.outline} fill="var(--fg)" />
        {first.eyes.map((e, i) => (
          <g key={i === 0 ? "left" : "right"} data-m="eye" transform={e.at}>
            <g data-m="open" transform={e.open}>
              <ellipse rx="3.9" ry="4.6" fill="var(--bg)" />
              <circle data-m="pupil" r="2.1" fill="var(--fg)" transform={first.pupil} />
            </g>
            <path
              data-m="closed"
              d={e.line}
              opacity={e.closed}
              fill="none"
              stroke="var(--bg)"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </g>
        ))}
        <g data-m="hat" transform={first.hat}>
          <path
            d="M9.6 13.4c0-3.9 4.9-6.6 11-6.6s11 2.5 11 5.6c0 1.5-1.5 2.4-3.4 2.4H12.4c-1.8 0-2.8-.5-2.8-1.4Z"
            fill="var(--accent)"
          />
          <path
            data-m="stalk"
            transform={first.stalk}
            d="M20.6 6.9c0-1.5.6-2.5 1.7-2.9"
            strokeWidth="1.6"
            {...line}
          />
        </g>
        <g data-m="lens" transform={first.lens} strokeWidth="1.9" {...line}>
          <circle r="6.4" />
          <path d="m4.7 4.7 4.6 5" strokeWidth="2.6" />
        </g>
      </g>
    </svg>
  );
}
