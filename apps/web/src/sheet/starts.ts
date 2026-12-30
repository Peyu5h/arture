import {
  addChart,
  applyBatch,
  type BatchInput,
  type Book,
  freeze,
  readRef,
  refRect,
  resize,
  setTable,
  type TableSpec,
} from "@arture/sheet";
import type { SheetStart } from "./start-list";

type Made = {
  name: string;
  batch: Omit<BatchInput, "label">;
  widths: number[];
  table: [area: string, tone: TableSpec["tone"]];
  frozen?: number;
  chart?: string;
};
const day = (from: number) => {
  const d = new Date(Date.now() + from * 86_400_000);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
const MONEY = { format: "#,##0.00" };
const HEAD = { bold: true, size: 20 } as const;

const MADE: Record<Exclude<SheetStart, "blank">, () => Made> = {
  budget: () => ({
    name: "Budget",
    batch: {
      writes: [
        { at: "A1", rows: [["Monthly budget"]] },
        {
          at: "A3",
          rows: [
            ["Where it goes", "Planned", "Spent", "Left"],
            ["Rent", 1200, 1200, "=B4-C4"],
            ["Food", 450, 386.4, "=B5-C5"],
            ["Travel", 160, 174.5, "=B6-C6"],
            ["Bills", 210, 198.2, "=B7-C7"],
            ["Fun", 180, 95, "=B8-C8"],
            ["Savings", 400, 400, "=B9-C9"],
            ["Total", "=SUM(B4:B9)", "=SUM(C4:C9)", "=SUM(D4:D9)"],
          ],
        },
      ],
      styles: [
        { at: "A1", style: HEAD },
        { at: "B4:D10", style: MONEY },
        { at: "A10:D10", style: { bold: true, top: { w: "thin" } } },
      ],
    },
    widths: [160, 112, 112, 112],
    table: ["A3:D9", "green"],
    chart: "A3:C9",
  }),
  invoice: () => ({
    name: "Invoice",
    batch: {
      writes: [
        { at: "A1", rows: [["Invoice"]] },
        {
          at: "A3",
          rows: [
            ["Number", "2026-001"],
            ["Date", day(0)],
            ["Due", "=B4+14"],
            ["For", "Name of the client"],
          ],
        },
        {
          at: "A8",
          rows: [
            ["Work", "Hours", "Rate", "Amount"],
            ["Design of the home page", 12, 60, "=B9*C9"],
            ["Photos and retouching", 5, 45, "=B10*C10"],
            ["Changes after review", 3, 60, "=B11*C11"],
          ],
        },
        {
          at: "C13",
          rows: [
            ["Subtotal", "=SUM(D9:D11)"],
            ["Tax 10%", "=D13*10%"],
            ["To pay", "=D13+D14"],
          ],
        },
      ],
      styles: [
        { at: "A1", style: HEAD },
        { at: "B3:B6", style: { align: "left" } },
        { at: "B4:B5", style: { format: "d mmm yyyy" } },
        { at: "C9:D11", style: MONEY },
        { at: "D13:D15", style: MONEY },
        { at: "C15:D15", style: { bold: true, top: { w: "medium" } } },
      ],
    },
    widths: [240, 128, 112, 128],
    table: ["A8:D11", "blue"],
  }),
  plan: () => ({
    name: "Plan",
    batch: {
      writes: [
        {
          at: "A1",
          rows: [
            ["Task", "Who", "Start", "Days", "End", "Done"],
            ["Agree on the goal", "Mina", day(0), 2, "=C2+D2", "100%"],
            ["First sketches", "Jonas", "=E2", 5, "=C3+D3", "60%"],
            ["Talk to five people", "Mina", "=E2", 4, "=C4+D4", "25%"],
            ["Build it", "Priya", "=E3", 10, "=C5+D5", "0%"],
            ["Test and fix", "Jonas", "=E5", 4, "=C6+D6", "0%"],
          ],
        },
        {
          at: "A8",
          rows: [["Everything", null, "=MIN(C2:C6)", "=E8-C8", "=MAX(E2:E6)", "=AVERAGE(F2:F6)"]],
        },
      ],
      styles: [
        { at: "C2:C8", style: { format: "d mmm" } },
        { at: "E2:E8", style: { format: "d mmm" } },
        { at: "F2:F8", style: { format: "0%" } },
        { at: "D8", style: { format: "0" } },
        { at: "A8:F8", style: { bold: true, top: { w: "thin" } } },
      ],
    },
    widths: [200, 96, 96, 72, 96, 80],
    table: ["A1:F6", "amber"],
    frozen: 1,
  }),
};

export const isSheetStart = (s: string | null): s is keyof typeof MADE => !!s && s in MADE;

// a first sheet with something on it, to change rather than to begin
export function begin(book: Book, start: keyof typeof MADE) {
  const { name, batch, widths, table, frozen, chart } = MADE[start]();
  const sheet = book.sheet(book.addSheet(name))!;
  const area = (ref: string) => refRect(readRef(ref)!);
  const done = applyBatch(book, { label: name, sheet: name, ...batch });
  if (!done.ok) throw new Error(done.error);
  resize(
    book,
    sheet,
    "cols",
    widths.map((w, i) => [i, w]),
  );
  setTable(book, sheet, area(table[0]), table[1]);
  if (batch.styles?.some((s) => s.style === HEAD)) resize(book, sheet, "rows", [[0, 40]]);
  if (frozen) freeze(book, sheet, "rows", frozen);
  if (chart) {
    const x = widths.reduce((a, b) => a + b, 0) + 32;
    addChart(book, sheet, { type: "columns", range: area(chart), x, y: 48 });
  }
}
