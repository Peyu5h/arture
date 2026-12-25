import type { ReactNode } from "react";
import type { StartId } from "../starts";

const line = (y: number, w: number, x = 8) => (
  <rect key={`${x}-${y}`} x={x} y={y} width={w} height={1.4} rx={0.4} opacity={0.4} />
);
const lines = (y: number, widths: number[], x = 8) => widths.map((w, i) => line(y + i * 3.4, w, x));
const head = (y: number, w: number, x = 8) => (
  <rect key={`h${y}`} x={x} y={y} width={w} height={2.6} rx={0.4} />
);
const boxes = { fill: "none", stroke: "currentColor", strokeWidth: 0.5 } as const;

// each page drawn small, with the shapes that are really on it
const ART: Record<"blank" | StartId, ReactNode> = {
  blank: <rect x={8} y={9} width={0.7} height={5} />,
  meeting: (
    <>
      {head(8, 22)}
      {line(14, 26)}
      <rect x={8} y={19} width={32} height={6} rx={0.4} opacity={0.14} />
      {[31, 36.5, 42].map((y) => (
        <g key={y}>
          <rect x={8} y={y - 1} width={2.8} height={2.8} {...boxes} />
          {line(y - 0.3, y > 36 && y < 40 ? 17 : 24, 14)}
        </g>
      ))}
    </>
  ),
  brief: (
    <>
      {head(8, 28)}
      {lines(14, [32, 24])}
      <g {...boxes} opacity={0.7}>
        <path d="M8 26h32v18h-32zM8 32h32M8 38h32M24 26v18" />
      </g>
    </>
  ),
  letter: (
    <>
      {lines(8, [14, 11, 13], 27)}
      {line(21, 12)}
      {lines(27, [32, 31, 32, 20])}
      {line(43, 9)}
      <path
        d="M8 51c2-4 3-4 3 0 1-3 3-3 3-1 2-2 4-2 7-1"
        {...boxes}
        strokeWidth={0.8}
        strokeLinecap="round"
      />
    </>
  ),
  proposal: (
    <>
      <rect x={0} y={0} width={48} height={22} opacity={0.14} />
      {head(27, 25)}
      {lines(33, [32, 27])}
      {[43, 47.5, 52].map((y) => (
        <g key={y}>
          {line(y, 15)}
          {line(y, 6, 34)}
        </g>
      ))}
    </>
  ),
  resume: (
    <>
      {head(8, 19)}
      {line(13, 28)}
      <path d="M8 18.5h32" {...boxes} />
      {[23, 34, 45].map((y) => (
        <g key={y}>
          {line(y, 7)}
          <rect x={18} y={y} width={13} height={1.9} rx={0.4} />
          {lines(y + 3.6, [22, 17], 18)}
        </g>
      ))}
    </>
  ),
};

// the ways to begin a document, here and on the dashboard
export const STARTS = [
  { id: "blank", label: "Blank page", note: "Just start writing" },
  { id: "meeting", label: "Meeting notes", note: "Topics and next steps" },
  { id: "brief", label: "Project brief", note: "Goal, scope and plan" },
  { id: "letter", label: "Letter", note: "Ready to sign" },
  { id: "proposal", label: "Proposal", note: "Offer, dates and price" },
  { id: "resume", label: "Resume", note: "One page" },
] as const satisfies readonly { id: keyof typeof ART; label: string; note: string }[];

export const PageArt = ({ id, className }: { id: keyof typeof ART; className?: string }) => (
  <svg viewBox="0 0 48 62.4" fill="currentColor" aria-hidden="true" className={className}>
    {ART[id]}
  </svg>
);
