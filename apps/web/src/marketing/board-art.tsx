import { BASS, BRIDGE, CREAM, GOLD, HOLE, INK, STRINGS } from "./jazz";

// the kit around the jazz poster. each piece is one drawing, so it scales with its frame;
// what the hall's colour touches reads --kit, and one change recolours all five
const KIT = "var(--kit)";
const PAPER = "#fdfbf6";
const NOTE = "#1b1a17";

export const SETS = [
  ["9:00", "The quartet"],
  ["10:15", "Open mic"],
  ["11:30", "The late set"],
];
export const COSTS: [string, number][] = [
  ["Quartet", 900],
  ["Hall", 650],
  ["Sound", 400],
  ["Posters", 120],
  ["Drinks", 580],
];
export const TOTAL = COSTS.reduce((n, [, c]) => n + c, 0);
export const HEADLINE = ["The Lantern", "Hall goes late"];
const LINES = [100, 94, 98, 62, 0, 96, 90, 100, 71];

function Strings({ d, width = 5 }: { d: number; width?: number }) {
  return (
    <g fill="none" stroke={GOLD} strokeWidth={width}>
      {[0, 1, 2, 3].map((i) => (
        <path key={i} className="kit-string" d={`M${d + i * 34} -40 L${d - 190 + i * 62} 1700`} />
      ))}
    </g>
  );
}

export function DeckArt() {
  return (
    <svg viewBox="0 0 1600 900" aria-hidden className="kit-art">
      <rect data-s="deck-ground" width="1600" height="900" fill={INK} />
      <g data-s="deck-bass">
        <path d={BASS} transform="translate(560 -300)" fill={KIT} />
        <Strings d={1470} />
      </g>
      <g className="font-display" fontSize="150" fill={CREAM}>
        <text data-s="deck-title-0" x="90" y="220">
          Three sets,
        </text>
        <text data-s="deck-title-1" x="90" y="370" fontStyle="italic" fill={GOLD}>
          one night
        </text>
      </g>
      {SETS.map(([time, name], i) => (
        <g key={time} data-s={`deck-set-${i}`} fontSize="54" fill={CREAM}>
          <text x="92" y={560 + i * 96} fontWeight="600" fill={GOLD}>
            {time}
          </text>
          <text x="290" y={560 + i * 96}>
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function NoteArt() {
  return (
    <svg viewBox="0 0 900 1090" aria-hidden className="kit-art">
      <rect data-s="note-ground" width="900" height="1090" fill={PAPER} />
      <text data-s="note-date" x="80" y="130" fontSize="38" fill="#6d675c">
        For release, 3 March
      </text>
      <g className="font-display" fontSize="140" fill={NOTE}>
        {HEADLINE.map((l, i) => (
          <text key={l} data-s={`note-head-${i}`} x="78" y={290 + i * 132}>
            {l}
          </text>
        ))}
      </g>
      {LINES.map((w, i) => (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed lines
          key={i}
          data-s={`note-line-${i}`}
          className="origin-left [transform-box:fill-box]"
          x="80"
          y={550 + i * 52}
          width={w * 7.4}
          height="16"
          rx="8"
          fill={NOTE}
          opacity="0.22"
        />
      ))}
    </svg>
  );
}

export function SheetArt() {
  return (
    <svg viewBox="0 0 1600 1320" aria-hidden className="kit-art">
      <rect width="1600" height="1320" fill="var(--surface)" />
      <rect width="1600" height="120" fill="var(--surface-raised)" />
      <rect data-s="sheet-sum" y="1100" width="1600" height="220" fill={KIT} />
      <g stroke="var(--border)" strokeWidth="3">
        {[120, 316, 512, 708, 904, 1100].map((y) => (
          <path key={y} d={`M0 ${y}H1600`} />
        ))}
        <path d="M150 0V1320M1080 0V1320" />
      </g>
      <g fontSize="50" fill="var(--fg-muted)">
        <text x="200" y="78">
          Item
        </text>
        <text x="1530" y="78" textAnchor="end">
          Cost, $
        </text>
      </g>
      <g fontSize="78" fill="var(--fg)">
        {COSTS.map(([item, cost], i) => (
          <g key={item}>
            <text x="75" y={244 + i * 196} textAnchor="middle" fontSize="50" opacity="0.55">
              {i + 1}
            </text>
            <text data-s={`sheet-item-${i}`} x="200" y={246 + i * 196}>
              {item}
            </text>
            <text data-s={`sheet-cost-${i}`} x="1530" y={246 + i * 196} textAnchor="end">
              {cost}
            </text>
          </g>
        ))}
      </g>
      <g fontSize="92" fontWeight="650" fill={INK}>
        <text x="200" y="1242">
          Total
        </text>
        <text data-s="sheet-total" x="1530" y="1242" textAnchor="end">
          {TOTAL.toLocaleString("en-US")}
        </text>
      </g>
    </svg>
  );
}

// the poster's bass, close up, with the words a reel puts over the picture
export const LINES_OVER = ["The quartet, live", "Doors at 9 pm"];
export function ReelArt() {
  return (
    <svg viewBox="0 0 900 1600" aria-hidden className="kit-art">
      <rect data-s="reel-ground" width="900" height="1600" fill={KIT} />
      <g data-s="reel-bass" className="kit-play">
        <g transform="translate(-562 -170) scale(1.36)">
          <path d={BASS} fill={INK} />
          <path d={HOLE} fill={KIT} />
          <g fill="none" stroke={GOLD} strokeWidth="6">
            {STRINGS.map((d) => (
              <path key={d} className="kit-string" d={d} />
            ))}
          </g>
          <path d={BRIDGE} fill={CREAM} />
        </g>
      </g>
      <g fontFamily="var(--font-poster)" fill={CREAM}>
        <text data-s="reel-word-0" x="60" y="300" fontSize="250">
          FRI
        </text>
        <text data-s="reel-word-1" x="60" y="560" fontSize="250">
          14
        </text>
      </g>
      {LINES_OVER.map((l, i) => (
        <g key={l} data-s={`reel-over-${i}`}>
          <rect
            x="60"
            y={1140 + i * 128}
            width={[640, 530][i]}
            height="112"
            rx="20"
            fill={i ? GOLD : PAPER}
          />
          <text x="94" y={1218 + i * 128} fontSize="68" fontWeight="650" fill={INK}>
            {l}
          </text>
        </g>
      ))}
      <text data-s="reel-line" x="62" y="1478" fontSize="46" fontWeight="500" fill={CREAM}>
        @thelanternhall
      </text>
      <path d="M60 1530H840" stroke={CREAM} strokeOpacity="0.3" strokeWidth="10" />
      <path
        data-s="reel-bar"
        className="origin-left [transform-box:fill-box]"
        d="M60 1530H840"
        stroke={CREAM}
        strokeWidth="10"
      />
    </svg>
  );
}
