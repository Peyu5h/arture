import { FileUp } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { SHEET_STARTS, type SheetStart } from "@/sheet/start-list";
import { AllTemplates } from "./all-templates";
import { useMaker } from "./make";
import { Begin, row, Sheet } from "./sheet";

const BIG = 1.2;
const box = { w: 280, h: 210, zoom: BIG } as const;
const cell = (x: number, y: number, w: number, dark = false) => (
  <rect key={`${x} ${y}`} x={x} y={y} width={w} height={1.8} rx={0.4} opacity={dark ? 1 : 0.4} />
);
const lines = (from: number, n: number, cols: [x: number, w: number][]) =>
  Array.from({ length: n }, (_, i) => cols.map(([x, w]) => cell(x, from + i * 5, w - (i % 3))));

// what is on each of them, drawn small
const ART: Record<SheetStart, ReactNode> = {
  blank: <rect x={8} y={5} width={16} height={5} fill="none" stroke="currentColor" />,
  budget: (
    <>
      <rect x={8} y={5} width={28} height={5} opacity={0.18} />
      {lines(11.6, 5, [
        [10, 9],
        [28, 6],
      ])}
      {cell(10, 38, 7, true)}
      {cell(28, 38, 6, true)}
      {[14, 9, 18, 12].map((h, i) => (
        <rect
          key={h}
          x={42 + i * 4.5}
          y={36 - h}
          width={3}
          height={h}
          opacity={i === 2 ? 1 : 0.4}
        />
      ))}
    </>
  ),
  invoice: (
    <>
      <rect x={8} y={5} width={14} height={3} />
      {lines(11.6, 2, [[10, 8]])}
      <rect x={8} y={20} width={52} height={5} opacity={0.18} />
      {lines(26.6, 2, [
        [10, 18],
        [40, 5],
        [52, 6],
      ])}
      {cell(40, 40, 6, true)}
      {cell(51, 40, 7, true)}
    </>
  ),
  plan: (
    <>
      <rect x={8} y={5} width={52} height={5} opacity={0.18} />
      {lines(11.6, 6, [[10, 14]])}
      {[
        [28, 7],
        [32, 10],
        [38, 8],
        [43, 12],
        [50, 9],
      ].map(([x, w], i) => (
        <rect key={x} x={x} y={11 + i * 5} width={w} height={3} opacity={i < 2 ? 1 : 0.4} />
      ))}
    </>
  ),
};

const Art = ({ id }: { id: SheetStart }) => (
  <svg viewBox="0 0 64 48" fill="currentColor" strokeWidth={0.5} aria-hidden className="size-full">
    <path
      d="M0 5h64M0 10h64M0 15h64M0 20h64M0 25h64M0 30h64M0 35h64M0 40h64M0 45h64M8 0v48M24 0v48M36 0v48M48 0v48M60 0v48"
      stroke="currentColor"
      strokeWidth={0.25}
      opacity={0.3}
    />
    {ART[id]}
  </svg>
);

export function SheetStarts() {
  const make = useMaker();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <h2 className="font-semibold text-sm">What kind of sheet?</h2>
      <ul className={`${row} mt-5`}>
        {SHEET_STARTS.map((s) => (
          <Begin
            key={s.id}
            name={s.label}
            note={s.note}
            onClick={() =>
              make.sheet(s.id === "blank" ? {} : { start: { id: s.id, title: s.label } })
            }
          >
            <Sheet {...box}>
              <Art id={s.id} />
            </Sheet>
          </Begin>
        ))}
        <AllTemplates kind="sheet" w={box.w} h={box.h} onPick={(start) => make.sheet({ start })} />
        <Begin name="Open a file" note="Excel or CSV" onClick={() => input.current?.click()}>
          <Sheet {...box} className="border-dashed">
            <FileUp size={20} strokeWidth={1.25} absoluteStrokeWidth />
          </Sheet>
        </Begin>
        <input
          ref={input}
          type="file"
          accept=".xlsx,.xlsm,.csv,.tsv"
          aria-label="Choose a spreadsheet"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) make.sheet({ file });
          }}
        />
      </ul>
    </>
  );
}
