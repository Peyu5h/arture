import { expect, it } from "vitest";
import { arranged, levels, mirrored, rtl } from "../../src/render/bidi";

const words = new Intl.Segmenter(undefined, { granularity: "word" });
// what stands in a row from its left
function row(text: string) {
  const parts = [...words.segment(text)].map((s) => s.segment);
  const depth = levels(parts, rtl(text));
  const all = parts.map((part, i) => ({ part, level: depth[i]! }));
  return arranged(all)
    .map((p) => (p.level === 1 ? mirrored(p.part) : p.part))
    .join("|")
    .replaceAll("| |", " ");
}

// each as browsers place it
it.each([
  ["مرحبا iPhone 15 Pro بك", "بك iPhone 15 Pro مرحبا"],
  ["hello مرحبا بك world", "hello بك مرحبا world"],
  ["اشتر iPhone (256 GB) الآن", "الآن iPhone (|256 GB|) اشتر"],
  ["كلمة (hello) جديدة", "جديدة (|hello|) كلمة"],
  ["Say مرحبا بك, now", "Say بك مرحبا|, now"],
  ["الساعة 10:30 مساء", "مساء 10|:|30 الساعة"],
  ["السعر $49.99 فقط!", "!|فقط 49.99|$ السعر"],
  ["20% خصم", "خصم 20|%"],
  ["٢٠% خصم", "خصم %|٢٠"],
  ["دعم 5G و Wi فقط", "فقط Wi و 5G دعم"],
  ["שלום 10-20 iPhone", "iPhone 10|-|20 שלום"],
  ["plain (words) 10-20, 5%", "plain (|words|) 10|-|20|, 5|%"],
])("%s", (text, from) => {
  expect(row(text)).toBe(from);
});

it("takes the way of a paragraph from its first letter", () => {
  expect(["١٢ hello", "你好 مرحبا", "15 مرحبا hello", "(שלום)", "10:30", ""].map(rtl)).toEqual([
    false,
    false,
    true,
    true,
    false,
    false,
  ]);
});
