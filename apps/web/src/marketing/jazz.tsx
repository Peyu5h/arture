import { cn } from "@arture/ui";
import type { Part } from "./studio/work";

// "Jazz session" from the template gallery, a poster arture drew: the same paths and type, as
// parts a scene can build one by one. data-s names each part
export const INK = "#101932";
export const RED = "#ff592e";
export const GOLD = "#ffbb50";
export const CREAM = "#ffe7b3";
export const BASS =
  "M1080 196C858 212 665 335 679 589L716 581C752 687 725 804 608 841L579 819C436 955 373 1170 425 1350L1080 1350Z";

const fill = (name: string): Part["facts"] => [
  ["Fill", name],
  ["Border", "None"],
  ["Opacity", "100%"],
];
const type = (font: string, size: number): Part["facts"] => [
  ["Font", font],
  ["Size", `${size}`],
  ["Align", "Left"],
];
export const PARTS: Part[] = [
  { id: "ink", name: "Midnight ink", facts: fill("Ink") },
  { id: "bass", name: "Double bass", facts: fill("Vermilion") },
  { id: "neck", name: "Fingerboard", facts: fill("Ink") },
  { id: "hole", name: "Sound hole", facts: fill("Ink") },
  { id: "bridge", name: "Bridge", facts: fill("Cream") },
  { id: "tail", name: "Tailpiece", facts: fill("Ink") },
  { id: "strings", name: "Four strings", facts: fill("Gold") },
  { id: "late", name: "Late-night", facts: type("Instrument Serif", 126) },
  { id: "jazz", name: "Jazz", facts: type("Anton", 333) },
  { id: "session", name: "Session", facts: type("Instrument Serif", 201) },
  { id: "facts", name: "Venue and date", facts: type("DM Sans", 47) },
];

export const HOLE =
  "M757 861C719 815 808 778 802 842 800 876 739 930 711 972L727 972 701 988C654 1071 644 1132 591 1133 545 1133 559 1065 594 1084Q611 1094 598 1113C631 1091 633 1037 667 987L646 988 678 970C711 915 776 883 785 850Q775 876 757 861Z";
export const BRIDGE = "M754 1006Q913 990 1060 1057L1039 1102Q902 1043 756 1055Z";
export const STRINGS = [
  "M988 0 794 1029 778 1253",
  "M1017 0 862 1033 825 1260",
  "M1046 0 930 1045 872 1268",
  "M1075 0 998 1064 919 1278",
];

export function Jazz({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1080 1350" aria-hidden className={cn("block", className)}>
      <rect data-s="ink" width="1080" height="1350" fill={INK} />
      <path data-s="bass" d={BASS} fill={RED} />
      <path data-s="neck" d="M975 0H1080V420L1034 780Q927 744 827 755Z" fill={INK} />
      <path data-s="hole" d={HOLE} fill={INK} />
      <path data-s="bridge" d={BRIDGE} fill={CREAM} />
      <path data-s="tail" d="M743 1200Q849 1185 960 1237L897 1350H748Z" fill={INK} />
      <g data-s="strings" fill="none" stroke={GOLD} strokeWidth="5">
        {STRINGS.map((d, i) => (
          <path key={d} data-s={`string-${i}`} d={d} pathLength={1} strokeDasharray="1" />
        ))}
      </g>
      <g className="font-display" fontStyle="italic">
        <text data-s="late" data-text="Late-night" x="58" y="150" fontSize="125.6" fill={GOLD}>
          Late-night
        </text>
        <text data-s="session" data-text="Session" x="60" y="711" fontSize="200.8" fill={CREAM}>
          Session
        </text>
      </g>
      <text
        data-s="jazz"
        data-text="JAZZ"
        x="53"
        y="510"
        fontSize="332.9"
        fill={CREAM}
        fontFamily="var(--font-poster)"
      >
        JAZZ
      </text>
      <g data-s="facts" fontSize="47" fontWeight="500" fill={CREAM}>
        <text
          data-s="fact-0"
          data-text="The Lantern Hall"
          x="60"
          y="897"
          fontWeight="700"
          fill={GOLD}
        >
          The Lantern Hall
        </text>
        <text data-s="fact-1" data-text="Friday 14 March" x="60" y="967">
          Friday 14 March
        </text>
        <text data-s="fact-2" data-text="9 pm / $15" x="60" y="1034">
          9 pm / $15
        </text>
      </g>
    </svg>
  );
}
