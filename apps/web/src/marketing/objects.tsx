import type { CSSProperties } from "react";

// desk objects for the margins, drawn in svg; fixed colours, like printed swatches
const FAN = ["#17160f", "#e5482a", "#f7b733", "#8fa58a", "#d9d3c4"];

function place(z: number, r: number, style?: CSSProperties) {
  return { "--z": z, "--r": r, ...style } as CSSProperties;
}

export function SwatchFan({
  className,
  z = 18,
  r = 0,
}: {
  className?: string;
  z?: number;
  r?: number;
}) {
  return (
    <svg
      viewBox="0 0 220 220"
      aria-hidden
      className={`object ${className ?? ""}`}
      style={place(z, r)}
    >
      {FAN.map((c, i) => (
        <g key={c} transform={`rotate(${-48 + i * 17} 40 180)`}>
          <rect x="28" y="20" width="26" height="170" rx="5" fill="#fbfaf6" stroke="#00000014" />
          <rect x="31" y="24" width="20" height="96" rx="2.5" fill={c} />
          <rect x="33" y="128" width="12" height="3" rx="1.5" fill="#00000026" />
          <rect x="33" y="135" width="8" height="3" rx="1.5" fill="#0000001a" />
        </g>
      ))}
      <circle cx="40" cy="180" r="6" fill="#bdb6a6" stroke="#00000026" />
      <circle cx="40" cy="180" r="2" fill="#7d7769" />
    </svg>
  );
}

export function SetSquare({
  className,
  z = 26,
  r = 0,
}: {
  className?: string;
  z?: number;
  r?: number;
}) {
  return (
    <svg
      viewBox="0 0 240 200"
      aria-hidden
      className={`object ${className ?? ""}`}
      style={place(z, r)}
    >
      <path
        d="M10 190 L10 10 L230 190 Z M44 156 L44 92 L122 156 Z"
        fill="#e5482a"
        fillOpacity="0.22"
        fillRule="evenodd"
        stroke="#e5482a"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      {Array.from({ length: 17 }, (_, i) => (
        <line
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed tick marks
          key={i}
          x1={10 + i * 12.5}
          y1="190"
          x2={10 + i * 12.5}
          y2={i % 4 === 0 ? 178 : 184}
          stroke="#7a2a17"
          strokeOpacity="0.6"
        />
      ))}
    </svg>
  );
}

export function PenPath({
  className,
  z = 12,
  r = 0,
}: {
  className?: string;
  z?: number;
  r?: number;
}) {
  return (
    <svg
      viewBox="0 0 260 160"
      aria-hidden
      className={`object ${className ?? ""}`}
      style={place(z, r)}
    >
      <path d="M20 130 C 70 10, 170 10, 240 110" fill="none" stroke="#17160f" strokeWidth="2.5" />
      <line x1="20" y1="130" x2="70" y2="10" stroke="#e5482a" strokeWidth="1" />
      <line x1="240" y1="110" x2="170" y2="10" stroke="#e5482a" strokeWidth="1" />
      <circle cx="70" cy="10" r="4.5" fill="#fff" stroke="#e5482a" strokeWidth="1.5" />
      <circle cx="170" cy="10" r="4.5" fill="#fff" stroke="#e5482a" strokeWidth="1.5" />
      <rect x="14" y="124" width="12" height="12" fill="#fff" stroke="#17160f" strokeWidth="1.5" />
      <rect x="234" y="104" width="12" height="12" fill="#17160f" />
    </svg>
  );
}
