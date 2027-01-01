import { FilePenLine, FileUp } from "lucide-react";
import { useRef } from "react";
import { PageArt, STARTS } from "@/docs/ui/start-art";
import { AllTemplates } from "./all-templates";
import { useMaker } from "./make";
import { Begin, row, Sheet } from "./sheet";

const BIG = 1.2;

export function DocStarts() {
  const make = useMaker();
  const input = useRef<HTMLInputElement>(null);
  const pdf = useRef<HTMLInputElement>(null);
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
        <Begin
          name="Open a file"
          note="Word, Markdown or text"
          onClick={() => input.current?.click()}
        >
          <Sheet w={210} h={273} zoom={BIG} className="border-dashed">
            <FileUp size={20} strokeWidth={1.25} absoluteStrokeWidth />
          </Sheet>
        </Begin>
        <Begin
          name="Open a PDF"
          note="Change, sign, merge or split it"
          onClick={() => pdf.current?.click()}
        >
          <Sheet w={210} h={273} zoom={BIG} className="border-dashed">
            <FilePenLine size={20} strokeWidth={1.25} absoluteStrokeWidth />
          </Sheet>
        </Begin>
        <AllTemplates
          kind="pdf"
          name="PDF forms"
          w={210}
          h={273}
          onPick={(s) => make.pdf([], s.id)}
        />
        <input
          ref={pdf}
          type="file"
          multiple
          accept=".pdf,application/pdf"
          aria-label="Choose PDF files"
          className="hidden"
          onChange={(e) => e.target.files?.length && make.pdf([...e.target.files])}
        />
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
