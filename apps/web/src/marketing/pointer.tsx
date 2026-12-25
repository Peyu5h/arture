import { cn } from "@arture/ui";

// a named collaborator cursor: ink for people, vermilion for the agent. its corner is the tip,
// so placing it at a point points at that point; data-ring and data-tip answer a press
export function Pointer({ label, agent }: { label: string; agent?: boolean }) {
  return (
    <span className="relative flex items-start gap-0.5">
      <span
        data-ring
        className={cn(
          "absolute -top-3 -left-3 size-6 rounded-full border-2 opacity-0",
          agent ? "border-brand" : "border-fg",
        )}
      />
      <svg
        data-tip
        viewBox="0 0 16 16"
        aria-hidden
        className={cn("size-4 origin-top-left", agent ? "text-brand" : "text-fg")}
        style={{ overflow: "visible" }}
      >
        <path d="M0 0 11.5 5.5 6 6.7 3.6 12.1Z" fill="currentColor" stroke="#fff" strokeWidth="1" />
      </svg>
      <span
        className={cn(
          "mt-3 rounded-sm px-1.5 py-0.5 font-medium text-2xs",
          agent ? "bg-[#b3341b] text-white" : "bg-fg text-bg",
        )}
      >
        {label}
      </span>
    </span>
  );
}
