// small drawn previews of each format; page content uses fixed document colours since pages stay light
import type { ArtKind } from "@/lib/presets";

const INK = "#18181b";
const MID = "#a1a1aa";
const SOFT = "#e4e4e7";
const BLOCK = "#d4d4d8";
const ACCENT = "var(--selection)";

function Page({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx="2"
      fill="var(--canvas-page)"
      stroke="var(--border)"
    />
  );
}

function Lines({
  x,
  y,
  w,
  n,
  gap = 5,
}: {
  x: number;
  y: number;
  w: number;
  n: number;
  gap?: number;
}) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <rect
          // biome-ignore lint/suspicious/noArrayIndexKey: static decorative art
          key={i}
          x={x}
          y={y + i * gap}
          width={i === n - 1 ? w * 0.6 : w}
          height="2"
          rx="1"
          fill={MID}
          opacity="0.55"
        />
      ))}
    </>
  );
}

const ART: Record<ArtKind, React.ReactNode> = {
  square: (
    <>
      <Page x={40} y={20} w={80} h={80} />
      <rect x={46} y={26} width={68} height={42} rx="1.5" fill={BLOCK} />
      <circle cx={100} cy={40} r={8} fill={ACCENT} />
      <rect x={46} y={74} width={44} height={5} rx="1" fill={INK} />
      <Lines x={46} y={84} w={56} n={2} />
    </>
  ),
  portrait: (
    <>
      <Page x={46} y={12} w={68} h={96} />
      <rect x={52} y={18} width={56} height={56} rx="1.5" fill={INK} />
      <rect x={58} y={56} width={30} height={5} rx="1" fill="#fafafa" />
      <rect x={52} y={80} width={40} height={4} rx="1" fill={INK} />
      <Lines x={52} y={89} w={50} n={2} />
    </>
  ),
  story: (
    <>
      <Page x={58} y={8} w={44} h={104} />
      <rect x={58} y={8} width={44} height={70} rx="2" fill={BLOCK} />
      <rect x={64} y={14} width={32} height={2} rx="1" fill="#fafafa" />
      <rect x={64} y={84} width={30} height={5} rx="1" fill={INK} />
      <Lines x={64} y={93} w={30} n={1} />
      <rect x={68} y={99} width={24} height={7} rx="3.5" fill={ACCENT} />
    </>
  ),
  slides: (
    <>
      <Page x={22} y={22} w={116} h={65} />
      <rect x={30} y={34} width={46} height={6} rx="1" fill={INK} />
      <Lines x={30} y={46} w={40} n={3} />
      <rect x={84} y={30} width={46} height={49} rx="1.5" fill={BLOCK} />
      <circle cx={118} cy={42} r={6} fill={ACCENT} />
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={22 + i * 30}
          y={93}
          width={26}
          height={15}
          rx="1.5"
          fill="var(--canvas-page)"
          stroke={i === 0 ? ACCENT : "var(--border)"}
        />
      ))}
    </>
  ),
  a4: (
    <>
      <Page x={50} y={8} w={60} h={104} />
      <rect x={57} y={16} width={34} height={5} rx="1" fill={INK} />
      <Lines x={57} y={27} w={46} n={4} />
      <rect x={57} y={50} width={46} height={26} rx="1.5" fill={BLOCK} />
      <Lines x={57} y={82} w={46} n={4} />
    </>
  ),
  banner: (
    <>
      <Page x={14} y={38} w={132} h={44} />
      <rect x={22} y={48} width={52} height={6} rx="1" fill={INK} />
      <Lines x={22} y={59} w={44} n={1} />
      <rect x={22} y={67} width={22} height={7} rx="3.5" fill={ACCENT} />
      <rect x={96} y={38} width={50} height={44} fill={BLOCK} />
      <circle cx={112} cy={60} r={12} fill={INK} />
    </>
  ),
  thumbnail: (
    <>
      <Page x={24} y={24} w={112} h={63} />
      <rect x={24} y={24} width={56} height={63} rx="2" fill={INK} />
      <rect x={30} y={36} width={40} height={8} rx="1" fill="#fafafa" />
      <rect x={30} y={48} width={30} height={8} rx="1" fill="#fafafa" />
      <rect x={30} y={70} width={26} height={8} rx="1" fill={ACCENT} />
      <circle cx={108} cy={55} r={18} fill={BLOCK} />
      <path d="M104 48 L 114 55 L 104 62 Z" fill={INK} />
    </>
  ),
  poster: (
    <>
      <Page x={52} y={6} w={56} h={108} />
      <circle cx={80} cy={36} r={18} fill={ACCENT} />
      <rect x={58} y={64} width={44} height={8} rx="1" fill={INK} />
      <rect x={58} y={75} width={32} height={8} rx="1" fill={INK} />
      <rect x={58} y={92} width={44} height={1} fill={MID} />
      <Lines x={58} y={97} w={44} n={2} />
    </>
  ),
  invite: (
    <>
      <Page x={50} y={10} w={60} h={100} />
      <rect x={55} y={15} width={50} height={90} rx="1" fill="none" stroke={MID} />
      <circle cx={80} cy={32} r={7} fill="none" stroke={ACCENT} strokeWidth="1.5" />
      <rect x={62} y={48} width={36} height={6} rx="1" fill={INK} />
      <rect x={68} y={58} width={24} height={6} rx="1" fill={INK} />
      <rect x={72} y={72} width={16} height={1} fill={ACCENT} />
      <Lines x={62} y={80} w={36} n={3} />
    </>
  ),
  card: (
    <>
      <Page x={30} y={32} w={100} h={57} />
      <rect x={38} y={42} width={10} height={10} rx="1" fill={ACCENT} />
      <rect x={38} y={62} width={44} height={5} rx="1" fill={INK} />
      <Lines x={38} y={72} w={34} n={2} />
      <Lines x={96} y={70} w={26} n={3} />
    </>
  ),
  cover: (
    <>
      <Page x={10} y={40} w={140} h={35} />
      <rect x={100} y={40} width={50} height={35} rx="2" fill={BLOCK} />
      <rect x={20} y={50} width={50} height={6} rx="1" fill={INK} />
      <Lines x={20} y={61} w={40} n={1} />
      <circle cx={32} cy={88} r={12} fill={SOFT} stroke="var(--border)" />
    </>
  ),
  custom: (
    <>
      <rect
        x={36}
        y={24}
        width={88}
        height={64}
        fill="none"
        stroke={ACCENT}
        strokeDasharray="3 3"
        rx="1"
      />
      {[
        [36, 24],
        [124, 24],
        [36, 88],
        [124, 88],
      ].map(([x, y]) => (
        <rect
          key={`${x}${y}`}
          x={(x as number) - 2.5}
          y={(y as number) - 2.5}
          width="5"
          height="5"
          fill="var(--canvas-page)"
          stroke={ACCENT}
        />
      ))}
      <rect x={62} y={95} width={36} height={10} rx="2" fill={ACCENT} />
      <rect x={67} y={99} width={26} height={2} rx="1" fill="#fff" />
    </>
  ),
  doc: (
    <>
      <Page x={44} y={10} w={72} h={100} />
      <rect x={52} y={19} width={40} height={6} rx="1" fill={INK} />
      <Lines x={52} y={31} w={56} n={3} />
      <rect x={50} y={47} width={60} height={14} rx="1.5" fill={ACCENT} opacity="0.12" />
      <Lines x={52} y={50} w={56} n={2} />
      <Lines x={52} y={67} w={56} n={5} />
    </>
  ),
  sheet: (
    <>
      <Page x={22} y={14} w={116} h={92} />
      {Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 4 }, (_, c) => (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: static decorative art
            key={`${r}-${c}`}
            x={22 + c * 20}
            y={14 + r * 12}
            width={20}
            height={12}
            fill={r === 0 ? SOFT : "none"}
            stroke="var(--border)"
          />
        )),
      )}
      {[16, 26, 20, 34].map((h, i) => (
        <rect
          key={h}
          x={110 + i * 6}
          y={96 - h}
          width={4}
          height={h}
          rx="0.5"
          fill={i === 3 ? ACCENT : BLOCK}
        />
      ))}
      <rect x={104} y={96} width={30} height={1} fill={MID} />
    </>
  ),
  whiteboard: (
    <>
      <Page x={14} y={14} w={132} h={92} />
      <rect x={26} y={28} width={30} height={26} rx="1.5" fill="#fde68a" />
      <rect x={104} y={26} width={30} height={26} rx="1.5" fill="#bfdbfe" />
      <rect x={64} y={68} width={30} height={26} rx="1.5" fill="#d9f99d" />
      <path d="M56 42 C 80 42, 80 38, 104 38" fill="none" stroke={MID} strokeWidth="1.2" />
      <path d="M44 54 C 44 78, 50 80, 64 80" fill="none" stroke={MID} strokeWidth="1.2" />
      <circle cx={118} cy={82} r={3} fill={ACCENT} />
    </>
  ),
  video: (
    <>
      <Page x={30} y={10} w={100} h={56} />
      <rect x={30} y={10} width={100} height={56} rx="2" fill={INK} />
      <path d="M75 30 L 89 38 L 75 46 Z" fill="#fafafa" />
      <rect
        x={30}
        y={74}
        width={100}
        height={34}
        rx="2"
        fill="var(--canvas-page)"
        stroke="var(--border)"
      />
      <rect x={36} y={80} width={34} height={8} rx="1" fill={BLOCK} />
      <rect x={72} y={80} width={46} height={8} rx="1" fill={BLOCK} />
      <rect x={36} y={92} width={58} height={8} rx="1" fill={ACCENT} opacity="0.35" />
      <rect x={84} y={76} width="1.5" height={28} fill={ACCENT} />
    </>
  ),
  site: (
    <>
      <Page x={18} y={14} w={124} h={92} />
      <rect x={18} y={14} width={124} height={10} rx="2" fill={SOFT} />
      {[24, 30, 36].map((x) => (
        <circle key={x} cx={x} cy={19} r="1.6" fill={MID} />
      ))}
      <rect x={28} y={34} width={56} height={7} rx="1" fill={INK} />
      <Lines x={28} y={46} w={48} n={2} />
      <rect x={28} y={58} width={22} height={7} rx="3.5" fill={ACCENT} />
      <rect x={92} y={32} width={42} height={36} rx="1.5" fill={BLOCK} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={28 + i * 36} y={76} width={32} height={22} rx="1.5" fill={SOFT} />
      ))}
    </>
  ),
};

export function FormatArt({ kind, className }: { kind: ArtKind; className?: string }) {
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true" className={className}>
      {ART[kind]}
    </svg>
  );
}
