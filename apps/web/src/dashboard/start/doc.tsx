import { FileUp } from "lucide-react";
import { useRef } from "react";
import { PageArt, STARTS } from "@/docs/ui/start-art";
import { AllTemplates } from "./all-templates";
import { useMaker } from "./make";
import { Begin, row, Sheet } from "./sheet";

const BIG = 1.2;

const ResumeArt = () => (
  <svg viewBox="0 0 64 83" fill="currentColor" aria-hidden className="size-full">
    <rect x={8} y={9} width={24} height={4} />
    <rect x={8} y={16} width={34} height={1.5} opacity={0.4} />
    {[26, 48].map((y) => (
      <g key={y}>
        <rect x={8} y={y} width={12} height={2} />
        <rect x={8} y={y + 3.5} width={48} height={0.4} opacity={0.4} />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={8} y={y + 7 + i * 3.5} width={44 - i * 6} height={1.4} opacity={0.4} />
        ))}
      </g>
    ))}
    <rect x={8} y={70} width={10} height={2} />
    <rect x={8} y={75} width={38} height={1.4} opacity={0.4} />
  </svg>
);

export function DocStarts() {
  const make = useMaker();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <h2 className="font-semibold text-sm">What kind of document?</h2>
      <ul className={`${row} mt-5`}>
        {STARTS.map((s) => (
          <Begin
            key={s.id}
            name={s.label}
            note={s.note}
            onClick={() => make.doc(s.id === "blank" ? {} : { start: s.id })}
          >
            <Sheet w={210} h={273} zoom={BIG}>
              <PageArt id={s.id} className="size-full" />
            </Sheet>
          </Begin>
        ))}
        <AllTemplates kind="doc" w={210} h={273} onPick={(s) => make.doc({ start: s.id })} />
        <Begin name="Resume" note="Ten designs, one set of facts" onClick={() => make.resume()}>
          <Sheet w={210} h={273} zoom={BIG}>
            <ResumeArt />
          </Sheet>
        </Begin>
        <Begin
          name="Open a file"
          note="Word, Markdown or text"
          onClick={() => input.current?.click()}
        >
          <Sheet w={210} h={273} zoom={BIG} className="border-dashed">
            <FileUp size={20} strokeWidth={1.25} absoluteStrokeWidth />
          </Sheet>
        </Begin>
        <input
          ref={input}
          type="file"
          accept=".docx,.md,.markdown,.txt"
          aria-label="Choose a document"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) make.doc({ file });
          }}
        />
      </ul>
    </>
  );
}
