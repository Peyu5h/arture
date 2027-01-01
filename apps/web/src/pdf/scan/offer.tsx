import { Button } from "@arture/ui";
import { X } from "lucide-react";
import { useState } from "react";
import type { PdfSession } from "../session";

// says what can be done about a page that is only a picture, where somebody would miss its words
export function ScanOffer({ s }: { s: PdfSession }) {
  const [quiet, setQuiet] = useState(false);
  if (quiet || !s.near?.scan || s.cropping) return null;
  return (
    <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
      <div className="flex items-center gap-1 rounded-md border border-border bg-surface p-1 pl-3 text-xs">
        This page is a scan
        <Button variant="ghost" onClick={() => s.set("scanning", true)}>
          Read its words
        </Button>
        <Button variant="ghost" size="icon" aria-label="Close" onClick={() => setQuiet(true)}>
          <X size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
        </Button>
      </div>
    </div>
  );
}
