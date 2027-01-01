import { expect, it } from "vitest";
import { decimals, inputOf, orderOf, plain, readInput, serial, written } from "../src";

const w = (v: number, code?: string) => written(v, code).text;

it("writes numbers by their format", () => {
  expect(w(1234.5, "#,##0.00")).toBe("1,234.50");
  expect(w(1234567.891, "#,##0")).toBe("1,234,568");
  expect(w(-1234.5, '"$"#,##0.00')).toBe("-$1,234.50");
  expect(w(-3, "0;(0)")).toBe("(3)");
  expect(w(0, '0;-0;"none"')).toBe("none");
  expect(w(0.075, "0.0%")).toBe("7.5%");
  expect(w(1.005, "0.00")).toBe("1.01");
  expect(w(-0.001, "0.00")).toBe("0.00");
  expect(w(1234567, '0.0,,"M"')).toBe("1.2M");
  expect(w(12345, "0.00E+00")).toBe("1.23E+04");
  expect(w(7, "000")).toBe("007");
  expect(w(0.5, "#.##")).toBe(".5");
  expect(w(5, 'General" pcs"')).toBe("5 pcs");
  expect(written(-2, "0;[Red]-0")).toEqual({ text: "-2", color: "red" });
  expect(w(1e21, "0")).toBe("1000000000000000000000");
});

it("writes dates and times", () => {
  const at = serial(2026, 3, 5, 14, 7, 9);
  expect(w(at, "yyyy-mm-dd hh:mm:ss")).toBe("2026-03-05 14:07:09");
  expect(w(at, "d mmm yy")).toBe("5 Mar 26");
  expect(w(at, "dddd, mmmm d")).toBe("Thursday, March 5");
  expect(w(at, "h:mm AM/PM")).toBe("2:07 PM");
  expect(w(1.5, "[h]:mm")).toBe("36:00");
  expect(serial(2026, 1, 1)).toBe(46023);
});

it("writes plain numbers short", () => {
  expect([0.1 + 0.2, 1 / 3, 1e15, 12, 1.5e-12].map(plain)).toEqual([
    "0.3",
    "0.33333333333",
    "1E+15",
    "12",
    "1.5E-12",
  ]);
});

it("adds and takes away decimals", () => {
  expect(decimals("#,##0.00", 1)).toBe("#,##0.000");
  expect(decimals("0.0%", -1)).toBe("0%");
  expect(decimals('"$"#,##0;("$"#,##0)', 1)).toBe('"$"#,##0.0;("$"#,##0.0)');
  expect(decimals(undefined, -1, 1.25)).toBe("0.0");
});

it("reads what people type", () => {
  const all: [string, unknown, string?][] = [
    ["12", 12],
    ["-1,234.5", -1234.5, "#,##0.00"],
    ["1,2", "1,2"],
    ["$12.50", 12.5, '"$"#,##0.00'],
    ["(5)", -5],
    ["12.5%", 0.125, "0.0%"],
    [".5", 0.5],
    ["1e3", 1000],
    ["TRUE", true],
    ["'007", "007"],
    ["2026-01-05", 46027, "yyyy-mm-dd"],
    ["1/5/2026", 46027, "m/d/yyyy"],
    ["5 Jan 2026", 46027, "d mmm yyyy"],
    ["Jan 5, 2026", 46027, "mmm d, yyyy"],
    ["2026-02-31", "2026-02-31"],
    ["9:30", 0.3958333333333333, "hh:mm"],
    ["38:30", 38.5 / 24, "[h]:mm"],
    ["38:75", "38:75"],
    ["May", "May"],
    ["-", "-"],
    ["12 apples", "12 apples"],
  ];
  for (const [text, value, format] of all)
    expect(readInput(text), text).toEqual({ value, ...(format && { format }) });
  expect(readInput("5", "0%").value).toBe(0.05);
  expect(readInput("007", "@").value).toBe("007");
});

it("reads short dates in the order of the cell, the list or the person", () => {
  const second = 46027 + 28;
  expect(readInput("2/2/2026")).toEqual({ value: second, format: "m/d/yyyy" });
  expect(readInput("5/1/2026", undefined, true)).toEqual({ value: 46027, format: "d/m/yyyy" });
  expect(readInput("5/1/2026", "dd/mm/yyyy").value).toBe(46027);
  expect(readInput("25/12/2026").format).toBe("d/m/yyyy");
  expect(readInput("5.1.2026")).toEqual({ value: 46027, format: "d.m.yyyy" });
  expect(readInput("5-1-2026", undefined, true).format).toBe("d-m-yyyy");
  expect(readInput("1-2-26").value).toBe("1-2-26");
  expect(orderOf(["x", "5/1/2026", "25/1/2026"])).toBe(true);
  expect(orderOf(["5/1/2026", "1/25/2026"])).toBe(false);
  expect(inputOf(46027, "d/m/yyyy")).toBe("5/1/2026");
});

it("what it writes for editing reads back the same", () => {
  for (const [v, format] of [
    [0.125, "0%"],
    [46027.5, "d mmm"],
    [46027, "m/d/yyyy"],
    ["007", undefined],
    [true, undefined],
    [-1.5e-9, undefined],
  ] as const)
    expect(readInput(inputOf(v, format), format).value).toBe(v);
});
