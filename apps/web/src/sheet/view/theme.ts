import type { TableSpec } from "@arture/sheet";

// the colours of the interface as a canvas can use them
export type Paint = {
  dark: boolean;
  bg: string;
  head: string;
  headOn: string;
  headAll: string;
  fg: string;
  muted: string;
  subtle: string;
  line: string;
  strong: string;
  select: string;
  wash: string;
  hit: string;
  danger: string;
  link: string;
  family: string;
  tones: string[];
  table: Record<TableSpec["tone"], { head: string; band: string; line: string }>;
};

// told apart from each other and readable as text, in both modes
const LIGHT = ["#1c62c9", "#157a48", "#a35200", "#b8286b", "#0b7285", "#8a5a00"];
const DARK = ["#7db1ff", "#5fcf94", "#ffa45c", "#ff8ab8", "#5fd0e6", "#e3c25a"];
export const tones = (dark: boolean) => (dark ? DARK : LIGHT);

const TABLE = { blue: "#2f6fd6", green: "#1f8f57", amber: "#c77700", red: "#cf3f36" };

let seen: { key: string; paint: Paint } | null = null;
// read again only when the mode or the theme is another one
export function paintOf(el: HTMLElement): Paint {
  const root = document.documentElement;
  const dark = root.classList.contains("dark");
  const key = `${dark} ${root.dataset.theme}`;
  if (seen?.key === key) return seen.paint;
  const probe = el.appendChild(document.createElement("i"));
  const of = (css: string) => {
    probe.style.color = css;
    return getComputedStyle(probe).color;
  };
  const mix = (c: string, part: number) => of(`color-mix(in oklab, ${c} ${part}%, transparent)`);
  const paint: Paint = {
    dark,
    bg: of(dark ? "var(--n-2)" : "var(--white)"),
    head: of(dark ? "var(--n-3)" : "var(--n-2)"),
    headOn: of("var(--n-4)"),
    headAll: of("var(--n-5)"),
    fg: of("var(--fg)"),
    muted: of("var(--fg-muted)"),
    subtle: of("var(--fg-subtle)"),
    line: of(dark ? "var(--n-4)" : "var(--n-5)"),
    strong: of("var(--n-7)"),
    select: of("var(--selection)"),
    wash: mix("var(--selection)", dark ? 14 : 8),
    hit: mix("var(--warning)", 34),
    danger: of("var(--danger-text)"),
    link: of("var(--link)"),
    family: getComputedStyle(el).fontFamily,
    tones: tones(dark),
    table: {
      plain: {
        head: of("var(--n-4)"),
        band: of(dark ? "var(--n-3)" : "var(--n-2)"),
        line: of("var(--n-7)"),
      },
      ...(Object.fromEntries(
        Object.entries(TABLE).map(([k, c]) => [
          k,
          { head: mix(c, dark ? 34 : 18), band: mix(c, dark ? 12 : 6), line: c },
        ]),
      ) as Omit<Paint["table"], "plain">),
    },
  };
  probe.remove();
  seen = { key, paint };
  return paint;
}

// the same for a picture that must not follow the mode
export const paper = (): Paint => ({
  dark: false,
  bg: "#ffffff",
  head: "#f7f7f7",
  headOn: "#ededed",
  headAll: "#e4e4e4",
  fg: "#1c1c1c",
  muted: "#707070",
  subtle: "#8c8c8c",
  line: "#e6e6e6",
  strong: "#cfcfcf",
  select: "#707070",
  wash: "transparent",
  hit: "transparent",
  danger: "#b3261e",
  link: "#1c62c9",
  family: getComputedStyle(document.body).fontFamily,
  tones: LIGHT,
  table: {
    plain: { head: "#ececec", band: "#f7f7f7", line: "#cfcfcf" },
    ...(Object.fromEntries(
      Object.entries(TABLE).map(([k, c]) => [k, { head: `${c}2e`, band: `${c}0f`, line: c }]),
    ) as Omit<Paint["table"], "plain">),
  },
});

const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
const light = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
// words without a colour of their own on a ground somebody chose
export const inkOn = (fill: string) => (light(fill) > 0.32 ? "#1a1a1a" : "#ffffff");
// a colour chosen for one mode, seen in the other: dark words are lifted off a dark sheet
const lifted = new Map<string, string>();
export function inkFor(color: string, dark: boolean): string {
  const l = light(color);
  if (dark ? l > 0.16 : l < 0.5) return color;
  const key = `${color}${dark}`;
  let to = lifted.get(key);
  if (!to) {
    const part = dark ? 0.55 - l : l - 0.3;
    to = `#${rgb(color)
      .map((v) => Math.round((v + ((dark ? 1 : 0) - v) * Math.min(0.75, part + 0.1)) * 255))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")}`;
    lifted.set(key, to);
  }
  return to;
}
