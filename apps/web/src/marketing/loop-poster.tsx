import { cn } from "@arture/ui";
import Image from "next/image";
import type { CSSProperties } from "react";

// "Shoe launch" from the example prompts, as parts a scene can build one by one: the same type,
// cutout and places. data-s names each part
export const DAY = "#ff3d2e";
export const NIGHT = "#15122b";
const CREAM = "#ffebe0";
const [W, H] = [1080, 1350];

export const PARTS = [
  { id: "ground", name: "Page colour" },
  { id: "lo", name: "Loop, L O" },
  { id: "p", name: "Loop, P" },
  { id: "o", name: "Loop, O" },
  { id: "shade", name: "Shoe shadow" },
  { id: "shoe", name: "Running shoe" },
  { id: "tag", name: "Tagline" },
  { id: "date", name: "Launch date" },
] as const;
export type Part = (typeof PARTS)[number]["id"];

const place = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: `${(x / W) * 100}%`,
  top: `${(y / H) * 100}%`,
  width: `${(w / W) * 100}%`,
  height: `${(h / H) * 100}%`,
});
const letters = "loop-type absolute inset-0 size-full overflow-visible";
const box = `0 0 ${W} ${H}`;
const SHOE = "/showcase/runner-shoe-e_background_removal.webp";
const DARK = "/showcase/runner-shoe-night-e_background_removal.webp";
// the heel goes behind the letter, so the shoe in front of it ends where the letter begins
const FRONT =
  "polygon(0 0,100% 0,100% 100%,28% 100%,31.4% 76.2%,28.5% 75%,25.5% 73.9%,22.5% 73.2%,19.5% 72.8%,16.5% 72.3%,0 60%)";

function Shoe({ night, className }: { night?: boolean; className?: string }) {
  return (
    <Image
      src={night ? DARK : SHOE}
      alt=""
      fill
      sizes="(min-width: 768px) 480px, 90vw"
      className={cn("object-fill", className)}
    />
  );
}

export function LoopPoster() {
  return (
    <>
      <span data-s="ground" className="absolute inset-0" style={{ background: DAY }} />
      <svg viewBox={box} aria-hidden className={letters} fill={CREAM}>
        <text data-s="lo" x="9" y="612" fontSize="765">
          LO
        </text>
        <text data-s="p" x="548" y="1080" fontSize="668">
          P
        </text>
      </svg>
      <span data-s="shade" className="loop-shoe loop-shade" style={place(109, 296, 1030, 589)}>
        <Shoe />
      </span>
      <span data-s="heel" className="loop-shoe" style={place(71, 229, 1030, 589)}>
        <Shoe />
        <Shoe night className="loop-night" />
      </span>
      <svg viewBox={box} aria-hidden className={letters} fill={CREAM}>
        <text data-s="o" x="15" y="1087" fontSize="668">
          O
        </text>
      </svg>
      <span
        data-s="photo"
        className="loop-photo"
        style={{ ...place(71, 229, 1030, 589), opacity: 0 }}
      >
        <span data-s="backdrop" className="loop-backdrop" />
        <Shoe />
      </span>
      <span
        data-s="shoe"
        className="loop-shoe"
        style={{ ...place(71, 229, 1030, 589), clipPath: FRONT }}
      >
        <Shoe />
        <Shoe night className="loop-night" />
      </span>
      <svg viewBox={box} aria-hidden className={letters} fill={CREAM}>
        <text data-s="tag" data-text="Less shoe. More go." x="50" y="1230" fontSize="105">
          Less shoe. More go.
        </text>
        <g data-s="date" fontSize="37" style={{ fontWeight: 700 }}>
          <text x="50" y="1287">
            Out 14 March
          </text>
          <text x="1030" y="1287" textAnchor="end">
            The new running shoe
          </text>
        </g>
        {/* the line without the air around it, for outlines and clicks */}
        <rect data-s="tag-box" x="50" y="1150" width="980" height="92" fill="none" />
      </svg>
    </>
  );
}
