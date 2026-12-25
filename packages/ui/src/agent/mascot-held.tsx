import { motion } from "motion/react";
import { type Held, loop } from "./mascot-moods";

const line = { fill: "none", stroke: "var(--accent)", strokeLinecap: "round" } as const;

// what the mascot works with, held at its right and moving the way that thing is used
export function HeldThing({ held, move }: { held: Held; move: boolean }) {
  if (held === "scissors")
    return (
      <g transform="translate(35 24)" {...line} strokeWidth="1.7">
        {[1, -1].map((side) => (
          <motion.g
            key={side}
            style={{ originX: "0px", originY: "0px" }}
            animate={move ? { rotate: [side * 26, side * 5, side * 26] } : undefined}
            initial={{ rotate: side * 20 }}
            transition={loop(0.5)}
          >
            <path d="M0 0V-9.5M0 0V4" />
            <circle cy="6" r="2.1" />
          </motion.g>
        ))}
      </g>
    );
  if (held === "camera")
    return (
      <g transform="translate(27.5 24)">
        <path d="M0 2h3l1.2-2h4.6L10 2h3v9H0Z" fill="var(--accent)" />
        <circle cx="6.5" cy="6.4" r="2.7" fill="var(--bg)" />
        <motion.circle
          cx="6.5"
          cy="6.4"
          r="2.7"
          fill="var(--fg)"
          animate={move ? { scale: [0, 0, 1, 0] } : { scale: 0 }}
          transition={{ duration: 1.6, repeat: Infinity, times: [0, 0.8, 0.86, 1] }}
        />
      </g>
    );
  if (held === "film")
    return (
      <g transform="translate(27 23)">
        <path d="M0 4h12.6v8.4H0Z" fill="var(--accent)" />
        <motion.path
          d="M0 3.2 12.6 3.2V.6H0Z"
          fill="var(--accent)"
          style={{ originX: 0, originY: 1 }}
          initial={{ rotate: -16 }}
          animate={move ? { rotate: [-24, 0, 0, -24] } : undefined}
          transition={{ duration: 1.2, repeat: Infinity, times: [0, 0.18, 0.6, 1] }}
        />
      </g>
    );
  return (
    <motion.g
      style={{ originX: "36px", originY: "34px" }}
      animate={move ? { x: [-1.4, 1.2, -1.4], y: [0, 1, 0], rotate: [0, 7, 0] } : undefined}
      transition={loop(0.42)}
    >
      <path d="m33.4 33.6.5-3.3 5-9.2 2.4 1.3-5 9.2Z" fill="var(--accent)" />
      <path d="m33.4 33.6.3-1.8 1.1.6Z" fill="var(--fg)" />
    </motion.g>
  );
}

// the lens it looks through, over its right eye
export function Lens() {
  return (
    <g {...line} strokeWidth="1.9">
      <circle cx="25.5" cy="24.5" r="6.4" />
      <path d="m30.2 29.2 4.6 5" strokeWidth="2.6" />
    </g>
  );
}
