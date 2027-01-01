import type { BatchInput } from "@arture/sheet";

// one sheet of a file to begin from, as the same plain data the agent writes
export type Page = Omit<BatchInput, "label"> & { sheet: string };
export type Made = () => Page[];

export const day = (from: number) => {
  const d = new Date(Date.now() + from * 86_400_000);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
type Style = NonNullable<BatchInput["styles"]>[number]["style"];
export const style = (at: string, s: Style) => ({ at, style: s });
export const money = (at: string) => style(at, { format: "#,##0.00" });
export const whole = (at: string) => style(at, { format: "#,##0" });
export const percent = (at: string) => style(at, { format: "0%" });
export const date = (at: string) => style(at, { format: "d mmm" });
export const total = (at: string) => style(at, { bold: true, top: { w: "thin" } });
// the name of the sheet over the table, and a line under it
export const title = (text: string, note: string) => ({ at: "A1", rows: [[text], [note]] });
export const titled = [style("A1", { bold: true, size: 20 }), style("A2", { color: "#7a776f" })];
export const sizes = (...px: number[]) => [
  { at: "1:1", px: 38 },
  ...px.map((w, i) => {
    const c = String.fromCharCode(65 + i);
    return { at: `${c}:${c}`, px: w };
  }),
];
// quiet grounds for states, readable with dark letters
export const GREEN = { fill: "#dfeedd", color: "#22301f" };
export const AMBER = { fill: "#fbe9cf", color: "#3a2a10" };
export const RED = { fill: "#fbe3df", color: "#4a1c14" };
