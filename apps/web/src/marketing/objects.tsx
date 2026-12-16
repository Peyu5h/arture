import type { CSSProperties } from "react";

// desk objects for the margins, drawn in svg
function place(z: number, r: number, style?: CSSProperties) {
  return { "--z": z, "--r": r, ...style } as CSSProperties;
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
