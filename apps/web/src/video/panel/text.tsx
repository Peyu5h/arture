import { addText } from "../add-media";
import type { Session } from "../session";

type Preset = Omit<Parameters<typeof addText>[1], "size" | "y"> & {
  name: string;
  // against the project's short side, so a preset looks the same in any shape
  size: number;
  y?: number;
  font: string;
};

const PRESETS: Preset[] = [
  { name: "Title", text: "Your title", size: 0.13, weight: 700, font: "Geist" },
  { name: "Headline", text: "HEADLINE", size: 0.17, weight: 400, font: "Anton" },
  { name: "Quote", text: "A line worth reading", size: 0.1, weight: 400, font: "Instrument Serif" },
  {
    name: "Subtitle",
    text: "What is being said",
    size: 0.052,
    weight: 500,
    font: "Geist",
    background: "#000000b3",
    y: 0.38,
  },
  { name: "Name", text: "Name, what they do", size: 0.045, weight: 600, font: "Geist", y: 0.3 },
];

export function TextPanel({ session }: { session: Session }) {
  return (
    <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
      {PRESETS.map((p) => (
        <li key={p.name}>
          <button
            type="button"
            onClick={() => {
              const { w, h } = session.tl.store.project;
              const short = Math.min(w, h);
              addText(session, {
                text: p.text,
                font: p.font,
                weight: p.weight ?? 600,
                size: Math.round(p.size * short),
                y: Math.round((p.y ?? 0) * h),
                ...(p.background && { background: p.background }),
              });
            }}
            className="block w-full rounded-sm border border-border bg-surface-raised px-3 py-3 text-left transition-colors duration-(--duration-fast) hover:border-border-control hover:bg-surface-raised-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 active:bg-surface-active"
          >
            <span className="block text-[11px] text-fg-subtle">
              <span className="sr-only">Add </span>
              {p.name}
            </span>
            <span
              aria-hidden
              className="mt-1 block truncate"
              style={{
                fontFamily: `"${p.font}"`,
                fontWeight: p.weight,
                fontSize: Math.max(14, p.size * 170),
                lineHeight: 1.2,
              }}
            >
              {p.background ? (
                <span className="rounded-[3px] bg-black/80 px-1.5 py-0.5 text-white">{p.text}</span>
              ) : (
                p.text
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
