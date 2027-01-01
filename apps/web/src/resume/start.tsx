import { newSection } from "@arture/resume";
import { FilePlus2, FileUp, LayoutTemplate, type LucideIcon } from "lucide-react";
import type { ResumeSession } from "./session";

// the first parts of a new one, in the order most of them have
const FIRST = ["summary", "work", "education", "skills"];

// three ways to begin, while there is nothing yet
export function Start({ s, onFile }: { s: ResumeSession; onFile: () => void }) {
  const blank = () => {
    const { value } = s.cv;
    s.cv.replace({ ...value, sections: FIRST.map((kind) => newSection(kind)) });
    s.go({ section: "person", field: "name" });
  };
  return (
    <div className="absolute inset-0 grid place-items-center overflow-auto bg-canvas p-6">
      <div className="w-full max-w-sm">
        <h2 className="font-semibold text-base">How do you want to begin?</h2>
        <div className="mt-4 divide-y divide-border rounded-md border border-border bg-surface">
          <Way
            Icon={LayoutTemplate}
            title="From a template"
            note="Filled in for a job like yours, to write over"
            onClick={() => s.set("library", true)}
          />
          <Way
            Icon={FileUp}
            title="From the resume I have"
            note="PDF, Word or text. It is read on this device"
            onClick={onFile}
          />
          <Way
            Icon={FilePlus2}
            title="From nothing"
            note="Your name first, then one part after another"
            onClick={blank}
          />
        </div>
      </div>
    </div>
  );
}

function Way({
  Icon,
  title,
  note,
  onClick,
}: {
  Icon: LucideIcon;
  title: string;
  note: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-start gap-3 p-3 text-left first:rounded-t-md last:rounded-b-md hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
    >
      <Icon size={18} strokeWidth={1.25} absoluteStrokeWidth aria-hidden className="mt-0.5" />
      <span>
        <span className="block font-medium text-sm">{title}</span>
        <span className="block text-fg-muted text-xs">{note}</span>
      </span>
    </button>
  );
}
