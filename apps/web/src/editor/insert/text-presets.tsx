"use client";

import { FONTS } from "@arture/templates";
import { useEffect } from "react";
import { ensureFont, registerFont } from "@/lib/font-catalogue";

export type TextPreset = {
  label: string;
  text: string;
  family: string;
  weight: number;
  size: number;
  w: number;
  spacing?: number;
  italic?: boolean;
};
const f = (k: keyof typeof FONTS) => FONTS[k];

// sizes are for a 1080 wide page and scale with it
export const BASICS: readonly TextPreset[] = [
  { label: "Heading", text: "Add a heading", ...f("grotesk"), size: 96, w: 720 },
  { label: "Subheading", text: "Add a subheading", ...f("sans"), size: 48, w: 600 },
  {
    label: "Body",
    text: "Add a little bit of body text",
    ...f("sans"),
    weight: 400,
    size: 28,
    w: 520,
  },
  { label: "Price", text: "$49 only", ...f("sans"), weight: 700, size: 72, w: 520 },
];
const STYLES: readonly TextPreset[] = [
  { label: "Editorial", text: "Slow mornings", ...f("serif"), size: 120, w: 720 },
  {
    label: "Magazine",
    text: "The Summer Issue",
    family: "Playfair Display",
    weight: 700,
    size: 96,
    w: 820,
    italic: true,
  },
  {
    label: "Headline",
    text: "OPEN LATE TONIGHT",
    family: "Bebas Neue",
    weight: 400,
    size: 150,
    w: 860,
  },
  { label: "Poster", text: "BIG NEWS", ...f("poster"), size: 180, w: 720 },
  { label: "Display wide", text: "VERSION TWO", ...f("wide"), size: 88, w: 820 },
  {
    label: "Rounded bold",
    text: "Hello there",
    family: "Unbounded",
    weight: 700,
    size: 90,
    w: 820,
  },
  {
    label: "Italic accent",
    text: "and other stories",
    ...f("soft"),
    size: 72,
    w: 640,
    italic: true,
  },
  { label: "Classic", text: "Since 1962", family: "EB Garamond", weight: 500, size: 96, w: 640 },
  { label: "Script", text: "with love", family: "Dancing Script", weight: 600, size: 120, w: 640 },
  { label: "Signature", text: "Sunday market", family: "Pacifico", weight: 400, size: 96, w: 760 },
  { label: "Handwritten", text: "note to self", family: "Caveat", weight: 600, size: 96, w: 640 },
  {
    label: "Marker",
    text: "DON'T MISS IT",
    family: "Permanent Marker",
    weight: 400,
    size: 88,
    w: 820,
  },
  { label: "Label", text: "VOL. 04  /  2026", ...f("mono"), size: 24, w: 420, spacing: 2 },
  { label: "Code", text: "build(): ship", family: "Space Mono", weight: 700, size: 48, w: 600 },
];
// "welcome" in each script, each in its own rounded display face
const SCRIPTS: readonly TextPreset[] = [
  { label: "Hindi", text: "स्वागत है", ...f("hindi"), size: 120, w: 760 },
  { label: "Marathi", text: "स्वागत आहे", ...f("hindi"), size: 120, w: 760 },
  { label: "Tamil", text: "வணக்கம்", ...f("tamil"), size: 104, w: 760 },
  { label: "Telugu", text: "స్వాగతం", ...f("telugu"), size: 112, w: 760 },
  { label: "Kannada", text: "ಸ್ವಾಗತ", ...f("kannada"), size: 112, w: 760 },
  { label: "Malayalam", text: "സ്വാഗതം", ...f("malayalam"), size: 104, w: 760 },
  { label: "Bengali", text: "স্বাগতম", ...f("bengali"), size: 112, w: 760 },
  { label: "Gujarati", text: "સ્વાગત છે", family: "Baloo Bhai 2", weight: 700, size: 112, w: 760 },
  { label: "Punjabi", text: "ਜੀ ਆਇਆਂ ਨੂੰ", family: "Baloo Paaji 2", weight: 700, size: 104, w: 860 },
  { label: "Urdu", text: "خوش آمدید", family: "Noto Nastaliq Urdu", weight: 700, size: 88, w: 760 },
  { label: "Arabic", text: "أهلا وسهلا", family: "Reem Kufi", weight: 700, size: 104, w: 760 },
  { label: "Vietnamese", text: "Chào mừng", family: "Pacifico", weight: 400, size: 104, w: 760 },
  { label: "Chinese", text: "欢迎光临", family: "Ma Shan Zheng", weight: 400, size: 128, w: 760 },
  { label: "Japanese", text: "ようこそ", family: "Kaisei Tokumin", weight: 400, size: 112, w: 760 },
  { label: "Korean", text: "환영합니다", family: "Black Han Sans", weight: 400, size: 112, w: 760 },
  { label: "Thai", text: "ยินดีต้อนรับ", family: "Mitr", weight: 600, size: 96, w: 760 },
  { label: "Sinhala", text: "සාදරයෙන් පිළිගනිමු", family: "Abhaya Libre", weight: 800, size: 80, w: 860 },
];
const ALL = [...BASICS, ...STYLES];

export function TextPresets({ onPick }: { onPick: (p: TextPreset) => void }) {
  useEffect(() => {
    for (const p of ALL) void ensureFont(p.family);
    for (const p of SCRIPTS) void registerFont(p.family);
  }, []);
  return (
    <div className="p-2">
      <Group title="Basics" items={BASICS} onPick={onPick} />
      <Group title="Font styles" items={STYLES} onPick={onPick} />
      <Group title="More scripts" items={SCRIPTS} onPick={onPick} />
    </div>
  );
}

function Group({
  title,
  items,
  onPick,
}: {
  title: string;
  items: readonly TextPreset[];
  onPick: (p: TextPreset) => void;
}) {
  return (
    <section className="pb-3">
      <h3 className="px-2 pb-1 text-fg-subtle text-xs">{title}</h3>
      <div>
        {items.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => void ensureFont(p.family).then(() => onPick(p))}
            className="block w-full overflow-hidden rounded-[8px] px-2 py-2 text-left transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
          >
            <span
              className="block truncate text-fg leading-tight"
              style={{
                fontFamily: `"${p.family}"`,
                fontWeight: p.weight,
                fontStyle: p.italic ? "italic" : undefined,
                fontSize: Math.min(30, Math.max(13, p.size / 3.4)),
                letterSpacing: p.spacing ? `${p.spacing / 20}em` : undefined,
              }}
            >
              {p.text}
            </span>
            <span className="mt-0.5 block text-fg-subtle text-xs">
              {p.label} · {p.family}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function textOps(p: TextPreset, pageId: string, cx: number, cy: number, scale: number) {
  const size = Math.round(p.size * scale);
  const w = Math.round(p.w * scale);
  const h = Math.round(size * 1.2);
  return [
    {
      op: "create" as const,
      id: "tmp_1",
      type: "text",
      parentId: pageId,
      props: {
        name: p.label,
        x: Math.round(cx - w / 2),
        y: Math.round(cy - h / 2),
        w,
        h,
        runs: [
          {
            text: p.text,
            font: p.family,
            weight: p.weight,
            size,
            color: "#1f1d1a",
            italic: p.italic,
            spacing: p.spacing,
          },
        ],
        align: "center",
        lineHeight: 1.1,
        autoSize: "height",
      },
    },
  ];
}
