import { ContextChip } from "@arture/ui/agent";
import { ArrowUp, Layers } from "lucide-react";

// the editor's own message box, for a picture of the editor: what is picked is what it changes
export function AskBox({ about }: { about?: string | undefined }) {
  return (
    <div className="mt-auto rounded-[12px] border border-border-strong bg-surface-raised max-md:hidden">
      <p className="min-h-13 px-3 pt-3 text-fg-subtle text-xs leading-normal">
        {about ? "Ask for a change to the selection" : "Describe a design or a change"}
      </p>
      <div className="flex h-11 items-center justify-between gap-1.5 px-2">
        <ContextChip
          icon={<Layers size={13} strokeWidth={1.5} className="shrink-0" />}
          label={about ?? "Whole page"}
        />
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-active text-fg-subtle">
          <ArrowUp size={15} strokeWidth={2} />
        </span>
      </div>
    </div>
  );
}
