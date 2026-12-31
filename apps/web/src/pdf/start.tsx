import { Button } from "@arture/ui";
import { FileUp } from "lucide-react";
import { blankPage } from "./bring";
import type { PdfSession } from "./session";

// what a file without pages shows
export function Start({ s, onPick }: { s: PdfSession; onPick: () => void }) {
  return (
    <div className="absolute inset-0 z-10 grid place-items-center overflow-y-auto bg-canvas p-6">
      <div className="w-full max-w-sm text-center">
        <button
          type="button"
          onClick={onPick}
          className="grid w-full place-items-center gap-1 rounded-md border border-border-control border-dashed bg-surface px-6 py-12 hover:border-fg hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <FileUp size={22} strokeWidth={1.25} aria-hidden className="mb-2" />
          <span className="font-medium text-sm">Choose a PDF</span>
          <span className="text-fg-muted text-xs">Or several, or pictures. Drop them here too</span>
        </button>
        <p className="mt-4 text-fg-muted text-xs">
          Files stay in this browser. Only when you ask Arture, it reads the pages your request
          needs.
        </p>
        <Button size="sm" className="mt-4" onClick={() => blankPage(s)}>
          Start with a blank page
        </Button>
      </div>
    </div>
  );
}
