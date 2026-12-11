import type { Editor } from "@tiptap/core";
import { TextStyle } from "@tiptap/extension-text-style";
import { fallbackCss } from "@/lib/indic-fonts";
import { MARK } from "./doc";

// the run style as inline css on one span per run
const CSS: Record<string, (v: never) => string | null> = {
  font: (v: string) => `font-family:${fallbackCss(v)}`,
  weight: (v: number) => `font-weight:${v}`,
  size: (v: number) => `font-size:${v}px`,
  color: (v: string) => `color:${v}`,
  italic: (v: boolean) => (v ? "font-style:italic" : null),
  underline: (v: boolean) => (v ? "text-decoration:underline" : null),
  spacing: (v: number) => (v ? `letter-spacing:${v}px` : null),
};

export const RunStyle = TextStyle.extend({
  name: MARK,
  addAttributes() {
    return Object.fromEntries(
      Object.entries(CSS).map(([key, css]) => [
        key,
        {
          default: null,
          parseHTML: (el: HTMLElement) => {
            const s = el.style;
            const v = {
              font: s.fontFamily.replace(/["']/g, "").split(",")[0] || null,
              weight: Number(s.fontWeight) || null,
              size: Number.parseFloat(s.fontSize) || null,
              color: null,
              italic: s.fontStyle === "italic",
              underline: s.textDecoration.includes("underline"),
              spacing: Number.parseFloat(s.letterSpacing) || 0,
            }[key];
            return v ?? null;
          },
          renderHTML: (a: Record<string, unknown>) => {
            const v = a[key];
            const style = v === null || v === undefined ? null : css(v as never);
            return style ? { style } : {};
          },
        },
      ]),
    );
  },
  addKeyboardShortcuts() {
    const toggle = (key: "italic" | "underline") => () =>
      this.editor
        .chain()
        .setMark(MARK, { [key]: !this.editor.getAttributes(MARK)[key] })
        .run();
    return {
      "Mod-b": () => toggleBold(this.editor),
      "Mod-i": toggle("italic"),
      "Mod-u": toggle("underline"),
    };
  },
});

export function toggleBold(editor: Editor) {
  const w = Number(editor.getAttributes(MARK).weight ?? 400);
  return editor
    .chain()
    .setMark(MARK, { weight: w >= 600 ? 400 : 700 })
    .run();
}
