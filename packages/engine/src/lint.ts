import type { DocStore } from "./doc-store";
import { backgroundOf, contrast } from "./resolve";

export interface LintIssue {
  id: string;
  kind: "off_page" | "tiny_text" | "low_contrast" | "empty_text";
  message: string;
}

export function lint(store: DocStore, pageId: string): LintIssue[] {
  const page = store.get(pageId);
  if (page?.type !== "page") return [];
  const issues: LintIssue[] = [];
  const minText = Math.max(12, Math.round(Math.min(page.w, page.h) / 60));
  for (const id of store.descendants(pageId)) {
    const n = store.get(id)!;
    if (!n.visible) continue;
    const { x, y } = store.absolute(id);
    if (x + n.w <= 0 || y + n.h <= 0 || x >= page.w || y >= page.h) {
      issues.push({ id, kind: "off_page", message: `${n.name ?? n.type} is outside the page` });
    }
    if (n.type !== "text") continue;
    const text = n.runs
      .map((r) => r.text)
      .join("")
      .trim();
    if (!text) issues.push({ id, kind: "empty_text", message: "text is empty" });
    const run = n.runs[0]!;
    if (run.size < minText)
      issues.push({
        id,
        kind: "tiny_text",
        message: `font ${run.size}px is below ${minText}px for this page size`,
      });
    const bg = backgroundOf(n.parentId ? store.get(n.parentId) : undefined) ?? page.background;
    const ratio = contrast(run.color.slice(0, 7), bg.slice(0, 7));
    if (ratio < 4.5)
      issues.push({
        id,
        kind: "low_contrast",
        message: `contrast ${ratio.toFixed(2)} against ${bg}, needs 4.5`,
      });
  }
  return issues;
}
