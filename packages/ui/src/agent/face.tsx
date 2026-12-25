export const INK =
  "M20 11.2c8.3 0 14.6 6.3 14.6 13.9S28.6 37.2 20 37.2 5.4 32.7 5.4 25.1 11.7 11.2 20 11.2Z";
export const BERET =
  "M9.6 13.4c0-3.9 4.9-6.6 11-6.6s11 2.5 11 5.6c0 1.5-1.5 2.4-3.4 2.4H12.4c-1.8 0-2.8-.5-2.8-1.4Z";
export const STALK = "M20.6 6.9c0-1.5.6-2.5 1.7-2.9";

// the mascot holding still, for places where it has nothing to do yet
export function Face({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden style={{ overflow: "visible" }}>
      <path d={INK} fill="var(--fg)" />
      <g transform="rotate(-6 20.6 14.8)" fill="var(--accent)">
        <path d={BERET} />
        <path
          d={STALK}
          stroke="var(--accent)"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
      </g>
      {[14.5, 25.5].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="24.5" rx="3.9" ry="4.6" fill="var(--bg)" />
          <circle cx={x} cy="24.8" r="2.1" fill="var(--fg)" />
        </g>
      ))}
    </svg>
  );
}
