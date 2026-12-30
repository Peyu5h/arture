import { Button } from "@arture/ui";
import { ImageUp } from "lucide-react";
import { blankPicture } from "./bring";
import type { Session } from "./session";

const BLANK = [
  { name: "Square", w: 1080, h: 1080 },
  { name: "Portrait", w: 1080, h: 1350 },
  { name: "Wide", w: 1920, h: 1080 },
] as const;

// what an empty photo shows: a picture to begin with, or a blank one
export function Start({ s, onImport }: { s: Session; onImport: () => void }) {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-y-auto p-6">
      <div className="w-full max-w-sm text-center">
        <button
          type="button"
          onClick={onImport}
          className="grid w-full place-items-center gap-1 rounded-md border border-border-control border-dashed bg-surface px-6 py-12 hover:border-fg hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <ImageUp size={22} strokeWidth={1.25} aria-hidden className="mb-2" />
          <span className="font-medium text-sm">Choose a photo</span>
          <span className="text-fg-muted text-xs">Or drop or paste one here</span>
        </button>
        <p className="mt-5 mb-2 text-fg-muted text-xs">Or start with a blank picture</p>
        <div className="flex justify-center gap-1.5">
          {BLANK.map(({ name, w, h }) => (
            <Button
              key={name}
              size="sm"
              title={`${w} × ${h}`}
              onClick={() => blankPicture(s, w, h)}
            >
              {name}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
